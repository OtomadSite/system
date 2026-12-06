<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<section class="_panel" :class="$style.root">
	<MkA :to="rankingPath" :class="$style.title">
		<i class="ti ti-trophy"></i> {{ title }}
	</MkA>
	<MkTab v-model="boardType" :tabs="tabs"/>
	<MkLoading v-if="fetching"/>
	<MkError v-else-if="failed" @retry="load"/>
	<div v-else-if="entries.length === 0" :class="$style.empty">{{ i18n.ts._otomadSite._home.noRankingEntries }}</div>
	<ol v-else :class="$style.list">
		<li v-for="entry in entries" :key="entry.item.id" :class="$style.entry">
			<span :class="$style.place">{{ entry.place }}</span>
			<div :class="$style.thumbnail">
				<img v-if="entry.item.thumbnailUrl" :src="entry.item.thumbnailUrl" :class="$style.thumbnailImage" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"/>
				<i v-else class="ti ti-photo-off"></i>
			</div>
			<a v-if="entry.item.originUrl" :href="entry.item.originUrl" target="_blank" rel="noopener noreferrer" :class="$style.entryTitle">{{ entry.item.title }}</a>
			<span v-else :class="$style.entryTitle">{{ entry.item.title }}</span>
		</li>
	</ol>
	<MkA :to="rankingPath" :class="$style.more">
		{{ i18n.ts._otomadSite._home.showAllRanking }} <i class="ti ti-chevron-right"></i>
	</MkA>
</section>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from "vue";
import type { Tab } from "@/components/MkTab.vue";
import MkTab from "@/components/MkTab.vue";
import { i18n } from "@/i18n.js";

type BoardType = "hourly" | "daily" | "weekly";

type RankingEntry = {
	place: number;
	item: {
		id: string;
		title: string;
		originUrl: string | null;
		thumbnailUrl: string | null;
	};
};

type LatestBoardResponse = {
	body: { entries: RankingEntry[] } | null;
};

const rankingApiUrl = "https://ranking.otomad.site/api/v1";

const props = withDefaults(defineProps<{
	siteId: "nicovideo" | "youtube";
	genreId: "otomad" | "are";
	boardTypes: BoardType[];
	limit?: number;
}>(), {
	limit: 5,
});

const boardType = ref<BoardType>(props.boardTypes.includes("daily") ? "daily" : props.boardTypes[0]);
const entries = ref<RankingEntry[]>([]);
const fetching = ref(true);
const failed = ref(false);
const cache = new Map<BoardType, RankingEntry[]>();
let latestRequestId = 0;

const rankingPath = computed(() => `/ranking/${props.siteId}/${props.genreId}`);

const title = computed(() => `${i18n.ts._otomadSite._home._sites[props.siteId]} ${i18n.ts._otomadSite._home._genres[props.genreId]}`);

const tabs = computed(() => props.boardTypes.map((type) => ({
	key: type,
	label: i18n.ts._otomadSite._home._boardTypes[type],
})) satisfies Tab<BoardType>[]);

async function load(): Promise<void> {
	const requestId = ++latestRequestId;
	const type = boardType.value;
	const cached = cache.get(type);

	if (cached) {
		entries.value = cached;
		failed.value = false;
		fetching.value = false;
		return;
	}

	fetching.value = true;
	failed.value = false;

	try {
		const response = await window.fetch(`${rankingApiUrl}/sites/${props.siteId}/genres/${props.genreId}/boards/latest?type=${type}`);

		// まだボードが無い場合は、空として扱う。
		if (response.status !== 404 && !response.ok) throw new Error(`ranking api responded with status ${response.status}`);

		const result = response.status === 404 ? [] : ((await response.json()) as LatestBoardResponse).body?.entries.slice(0, props.limit) ?? [];
		cache.set(type, result);

		// 取得中に別の種別へ切り替えられた場合は、結果を捨てる。
		if (requestId !== latestRequestId) return;

		entries.value = result;
	} catch {
		if (requestId !== latestRequestId) return;

		failed.value = true;
	}

	fetching.value = false;
}

watch(boardType, load, { immediate: true });
</script>

<style lang="scss" module>
.root {
	display: flex;
	flex-direction: column;
	gap: 8px;
	padding: 16px;
}

.title {
	font-weight: bold;
	font-size: 1.1em;
}

.empty {
	padding: 24px 0;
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
	gap: 10px;
}

.place {
	flex-shrink: 0;
	width: 1.6em;
	font-weight: bold;
	text-align: center;
	color: var(--MI_THEME-accent);
}

.thumbnail {
	display: flex;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	width: 96px;
	aspect-ratio: 16 / 9;
	overflow: clip;
	border-radius: calc(var(--MI-radius) / 2);
	background: var(--MI_THEME-bg);
}

.thumbnailImage {
	width: 100%;
	height: 100%;
	// 4:3で上下に黒帯が入る画像は、切り落として16:9に揃える。
	object-fit: cover;
}

.entryTitle {
	display: -webkit-box;
	overflow: hidden;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	word-break: break-word;
}

.more {
	margin-top: auto;
	align-self: flex-end;
	font-size: 90%;
}
</style>
