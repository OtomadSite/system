<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader :displayMyAvatar="true" :canOmitTitle="true">
	<div class="_spacer" style="--MI_SPACER-w: 1100px;">
		<div class="_gaps_m">
			<div :class="$style.links">
				<component
					:is="link.external ? 'a' : 'MkA'"
					v-for="link in links"
					:key="link.key"
					v-bind="link.external ? { href: link.to, target: '_blank', rel: 'noopener noreferrer' } : { to: link.to }"
					class="_panel"
					:class="$style.link"
				>
					<i :class="[link.icon, $style.linkIcon]"></i>
					<div :class="$style.linkTitle">{{ link.title }}</div>
					<div :class="$style.linkDescription">{{ link.description }}</div>
				</component>
			</div>
			<div :class="$style.rankings">
				<XRanking v-for="ranking in rankings" :key="ranking.siteId + ranking.genreId" :siteId="ranking.siteId" :genreId="ranking.genreId" :boardTypes="ranking.boardTypes"/>
			</div>
		</div>
	</div>
</PageWithHeader>
</template>

<script lang="ts" setup>
import XRanking from "./home.ranking.vue";
import { i18n } from "@/i18n.js";
import { definePage } from "@/page.js";

const links = [{
	key: "timeline",
	to: "/timeline",
	external: false,
	icon: "ti ti-timeline",
	title: i18n.ts.timeline,
	description: i18n.ts._otomadSite._home.timelineDescription,
}, {
	key: "featured",
	to: "/explore#featured",
	external: false,
	icon: "ti ti-bolt",
	title: i18n.ts.featured,
	description: i18n.ts._otomadSite._home.featuredDescription,
}, {
	key: "annex",
	to: "https://annex.otomad.site",
	external: true,
	icon: "ti ti-speakerphone",
	title: i18n.ts._otomadSite._home.annex,
	description: i18n.ts._otomadSite._home.annexDescription,
}, {
	key: "nicomiss",
	to: "https://nicomiss.otomad.site",
	external: true,
	icon: "ti ti-link",
	title: i18n.ts._otomadSite._home.nicomiss,
	description: i18n.ts._otomadSite._home.nicomissDescription,
}];

// YouTubeは取得が1日1回なので、時間別が無い。
const rankings: {
	siteId: "nicovideo" | "youtube";
	genreId: "otomad" | "are";
	boardTypes: ("hourly" | "daily" | "weekly")[];
}[] = [{
	siteId: "nicovideo",
	genreId: "otomad",
	boardTypes: ["hourly", "daily", "weekly"],
}, {
	siteId: "nicovideo",
	genreId: "are",
	boardTypes: ["hourly", "daily", "weekly"],
}, {
	siteId: "youtube",
	genreId: "otomad",
	boardTypes: ["daily", "weekly"],
}];

definePage(() => ({
	title: i18n.ts.home,
	icon: "ti ti-home",
}));
</script>

<style lang="scss" module>
.links {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
	gap: var(--MI-margin);
}

.link {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
	padding: 28px 16px;
	text-align: center;
	text-decoration: none;

	&:hover {
		color: var(--MI_THEME-accent);
	}
}

.linkIcon {
	font-size: 2.4em;
	color: var(--MI_THEME-accent);
}

.linkTitle {
	font-weight: bold;
	font-size: 1.2em;
}

.linkDescription {
	font-size: 90%;
	opacity: 0.7;
}

.rankings {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
	gap: var(--MI-margin);
}
</style>
