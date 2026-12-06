<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader v-model:tab="genreKey" :tabs="genreTabs">
	<div class="_spacer" style="--MI_SPACER-w: 900px;">
		<MkResult v-if="!genre" type="notFound" :text="i18n.ts._otomadSite._ranking.notFound"/>
		<div v-else class="_gaps">
			<MkTab v-model="selectedType" :tabs="typeTabs"/>
			<div v-if="boardItems.length > 0" :class="$style.nav">
				<MkButton rounded :disabled="olderBoardId === null" :aria-label="i18n.ts._otomadSite._ranking.previousBoard" @click="goBoard(olderBoardId)"><i class="ti ti-chevron-left"></i></MkButton>
				<MkSelect v-model="selectedBoardId" :items="boardItems" :class="$style.select"/>
				<MkButton rounded :disabled="newerBoardId === null" :aria-label="i18n.ts._otomadSite._ranking.nextBoard" @click="goBoard(newerBoardId)"><i class="ti ti-chevron-right"></i></MkButton>
			</div>
			<MkLoading v-if="fetching"/>
			<MkError v-else-if="failed" @retry="load"/>
			<div v-else-if="!board || board.entries.length === 0" :class="$style.empty">{{ i18n.ts._otomadSite._ranking.noBoard }}</div>
			<ol v-else :class="$style.list">
				<li v-for="entry in board.entries" :key="entry.item.id" class="_panel" :class="$style.entry">
					<div :class="$style.rank">
						<span :class="$style.place">{{ entry.place }}</span>
						<span v-if="entry.movement" :class="[$style.movement, $style[`movement_${entry.movement}`]]" :title="i18n.ts._otomadSite._ranking._movement[entry.movement]">
							<i v-if="entry.movement === 'up'" class="ti ti-arrow-up"></i>
							<i v-else-if="entry.movement === 'down'" class="ti ti-arrow-down"></i>
							<i v-else-if="entry.movement === 'same'" class="ti ti-minus"></i>
							<template v-else>{{ i18n.ts._otomadSite._ranking._movement.new }}</template>
						</span>
					</div>
					<div :class="$style.thumbnail">
						<img v-if="entry.item.thumbnailUrl" :src="entry.item.thumbnailUrl" :class="$style.thumbnailImage" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"/>
						<i v-else class="ti ti-photo-off"></i>
					</div>
					<div :class="$style.body">
						<a v-if="entry.item.originUrl" :href="entry.item.originUrl" target="_blank" rel="noopener noreferrer" :class="$style.entryTitle">{{ entry.item.title }}</a>
						<span v-else :class="$style.entryTitle">{{ entry.item.title }}</span>
						<div :class="$style.meta">
							<a v-if="entry.item.owner.originUrl" :href="entry.item.owner.originUrl" target="_blank" rel="noopener noreferrer">{{ entry.item.owner.name ?? i18n.ts._otomadSite._ranking.ownerUnknown }}</a>
							<span v-else>{{ entry.item.owner.name ?? i18n.ts._otomadSite._ranking.ownerUnknown }}</span>
							<MkTime :time="entry.item.publishedAt" mode="absolute"/>
						</div>
						<div :class="$style.stats">
							<span v-if="genre.siteId !== 'youtube'" :class="$style.points"><b>{{ formatNumber(entry.totalPoints) }}</b> {{ i18n.ts._otomadSite._ranking.points }}</span>
							<span v-for="stat in getStats(entry)" :key="stat.key">
								{{ stat.label }} {{ formatNumber(stat.count) }}<small v-if="stat.difference !== null" :class="$style.difference"> ({{ stat.difference >= 0 ? "+" : "" }}{{ formatNumber(stat.difference) }})</small>
							</span>
						</div>
					</div>
				</li>
			</ol>
		</div>
	</div>
</PageWithHeader>
</template>

<script lang="ts" setup>
import { computed, ref } from "vue";
import type { Tab as HeaderTab } from "@/components/global/MkPageHeader.tabs.vue";
import type { Tab } from "@/components/MkTab.vue";
import type { RankingBoard, RankingBoardSummary, RankingBoardType, RankingEntry } from "@/utility/ranking-api.js";
import MkButton from "@/components/MkButton.vue";
import MkSelect from "@/components/MkSelect.vue";
import MkTab from "@/components/MkTab.vue";
import { i18n } from "@/i18n.js";
import { definePage } from "@/page.js";
import { useRouter } from "@/router.js";
import { numberFormat } from "@/utility/intl-const.js";
import { fetchLatestRankingBoard, fetchRankingBoard, fetchRankingBoardList, findRankingGenre, formatRankingBoardId, getRankingBoardType, getRankingGenreTitle, rankingGenres } from "@/utility/ranking-api.js";

const props = defineProps<{
	siteId: string;
	genreId: string;
	boardId?: string;
	type?: string;
}>();

const router = useRouter();

const board = ref<RankingBoard | null>(null);
const boardSummaries = ref<RankingBoardSummary[]>([]);
const fetching = ref(true);
const failed = ref(false);
let latestRequestId = 0;

const genre = computed(() => findRankingGenre(props.siteId, props.genreId));

// ボードのIDが指定されていれば、そのIDの形から決める。無ければ、?type=。
// 未対応の値は、ジャンルの先頭の種別にする（ニコニコ動画は毎時、毎時が無いYouTubeは日間）。
const boardType = computed<RankingBoardType>(() => {
	const supportedTypes = genre.value?.boardTypes ?? [];
	const typeOfBoardId = props.boardId ? getRankingBoardType(props.boardId) : null;
	if (typeOfBoardId && supportedTypes.includes(typeOfBoardId)) return typeOfBoardId;
	return supportedTypes.find((type) => type === props.type) ?? supportedTypes[0] ?? "daily";
});

function getRankingPath(siteId: string, genreId: string, type: RankingBoardType): string {
	return `/ranking/${siteId}/${genreId}?type=${type}`;
}

const genreKey = computed({
	get: () => `${props.siteId}/${props.genreId}`,
	set: (key) => {
		const next = rankingGenres.find((candidate) => `${candidate.siteId}/${candidate.genreId}` === key);
		if (next) router.pushByPath(getRankingPath(next.siteId, next.genreId, next.boardTypes.includes(boardType.value) ? boardType.value : next.boardTypes[0]));
	},
});

const genreTabs = computed(() => rankingGenres.map((candidate) => ({
	key: `${candidate.siteId}/${candidate.genreId}`,
	title: getRankingGenreTitle(candidate.siteId, candidate.genreId),
})) satisfies HeaderTab[]);

const selectedType = computed({
	get: () => boardType.value,
	set: (type) => router.pushByPath(getRankingPath(props.siteId, props.genreId, type)),
});

const typeTabs = computed(() => (genre.value?.boardTypes ?? []).map((type) => ({
	key: type,
	label: i18n.ts._otomadSite._ranking._boardTypes[type],
})) satisfies Tab<RankingBoardType>[]);

// 一覧に無いボード（直近100件より古い、または一覧の取得後に作られた）を表示している場合は、選択肢に足す。
// 同じ種別のIDは、文字列の降順が、新しい順になる。
const boardItems = computed(() => {
	const ids = boardSummaries.value.map((summary) => summary.id);
	if (board.value && !ids.includes(board.value.id)) ids.push(board.value.id);
	return ids.sort().reverse().map((id) => ({ value: id, label: formatRankingBoardId(id) }));
});

const currentBoardIndex = computed(() => boardItems.value.findIndex((item) => item.value === board.value?.id));

// ボードが無い（存在しないIDなど）場合は、どちらにも移動しない。
// 一覧は新しい順なので、1つ後ろが古いボード。
const olderBoardId = computed(() => (currentBoardIndex.value >= 0 ? boardItems.value[currentBoardIndex.value + 1]?.value ?? null : null));

const newerBoardId = computed(() => (currentBoardIndex.value > 0 ? boardItems.value[currentBoardIndex.value - 1].value : null));

const selectedBoardId = computed({
	get: () => board.value?.id ?? "",
	set: (id) => goBoard(id),
});

function goBoard(id: string | null): void {
	if (id === null || id === board.value?.id) return;
	router.pushByPath(`/ranking/${props.siteId}/${props.genreId}/${encodeURIComponent(id)}`);
}

function formatNumber(value: number): string {
	return numberFormat.format(value);
}

function getStats(entry: RankingEntry) {
	return [
		{ key: "view", label: i18n.ts._otomadSite._ranking.views, count: entry.viewCount, difference: entry.viewCountDifference },
		{ key: "comment", label: i18n.ts._otomadSite._ranking.comments, count: entry.commentCount, difference: entry.commentCountDifference },
		{ key: "mylist", label: i18n.ts._otomadSite._ranking.mylists, count: entry.mylistCount, difference: entry.mylistCountDifference },
		{ key: "like", label: i18n.ts._otomadSite._ranking.likes, count: entry.likeCount, difference: entry.likeCountDifference },
	].filter((stat): stat is typeof stat & { count: number } => stat.count !== null);
}

async function load(): Promise<void> {
	const currentGenre = genre.value;
	if (!currentGenre) return;

	const requestId = ++latestRequestId;
	const { siteId, genreId } = currentGenre;

	fetching.value = true;
	failed.value = false;

	try {
		const [loadedBoard, boardList] = await Promise.all([
			props.boardId ? fetchRankingBoard(siteId, genreId, props.boardId) : fetchLatestRankingBoard(siteId, genreId, boardType.value),
			fetchRankingBoardList(siteId, genreId, boardType.value),
		]);

		if (requestId !== latestRequestId) return;

		board.value = loadedBoard;
		boardSummaries.value = boardList?.boards ?? [];
	} catch {
		if (requestId !== latestRequestId) return;

		failed.value = true;
	}

	fetching.value = false;
}

// ルートが変わると、ページごと作り直される（props は固定）ので、再読み込みの監視は要らない。
load();

definePage(() => ({
	title: genre.value ? `${getRankingGenreTitle(genre.value.siteId, genre.value.genreId)} ${i18n.ts.ranking}` : i18n.ts.ranking,
	icon: "ti ti-trophy",
}));
</script>

<style lang="scss" module>
.nav {
	display: flex;
	align-items: center;
	gap: 8px;
}

.select {
	flex: 1;
	min-width: 0;
}

.empty {
	padding: 48px 0;
	text-align: center;
	opacity: 0.7;
}

.list {
	display: flex;
	flex-direction: column;
	gap: 8px;
	margin: 0;
	padding: 0;
	list-style: none;
}

.entry {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 10px 14px 10px 8px;
}

.rank {
	display: flex;
	flex-shrink: 0;
	flex-direction: column;
	align-items: center;
	width: 3em;
}

.place {
	font-weight: bold;
	font-size: 1.4em;
	color: var(--MI_THEME-accent);
}

.movement {
	font-size: 70%;
	font-weight: bold;
	opacity: 0.8;
}

.movement_up {
	color: var(--MI_THEME-success);
}

.movement_down {
	color: var(--MI_THEME-error);
}

.movement_new {
	color: var(--MI_THEME-accent);
}

.thumbnail {
	display: flex;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	width: 144px;
	aspect-ratio: 16 / 9;
	overflow: clip;
	border-radius: calc(var(--MI-radius) / 2);
	background: var(--MI_THEME-bg);

	@media (max-width: 500px) {
		width: 96px;
	}
}

.thumbnailImage {
	width: 100%;
	height: 100%;
	// 4:3で上下に黒帯が入る画像は、切り落として16:9に揃える。
	object-fit: cover;
}

.body {
	display: flex;
	flex: 1;
	flex-direction: column;
	gap: 4px;
	min-width: 0;
}

.entryTitle {
	display: -webkit-box;
	overflow: hidden;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	font-weight: bold;
	word-break: break-word;
}

.meta {
	display: flex;
	flex-wrap: wrap;
	gap: 4px 12px;
	font-size: 85%;
	opacity: 0.75;
}

.stats {
	display: flex;
	flex-wrap: wrap;
	gap: 2px 12px;
	font-size: 85%;
}

.points {
	color: var(--MI_THEME-accent);
}

.difference {
	opacity: 0.7;
}
</style>
