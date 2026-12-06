/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { i18n } from "@/i18n.js";

export const rankingApiUrl = "https://ranking.otomad.site/api/v1";

export type RankingSiteId = "nicovideo" | "youtube";

export type RankingGenreId = "otomad" | "are";

export type RankingBoardType = "hourly" | "daily" | "weekly";

export type RankingMovement = "up" | "down" | "same" | "new";

export type RankingOwner = {
	type: "user" | "channel";
	id: string;
	name: string | null;
	originUrl: string | null;
};

export type RankingItem = {
	id: string;
	title: string;
	originUrl: string | null;
	thumbnailUrl: string | null;
	publishedAt: number;
	owner: RankingOwner;
};

export type RankingEntry = {
	place: number;
	previousPlace: number | null;
	movement: RankingMovement | null;
	totalPoints: number;
	viewCount: number;
	viewCountDifference: number | null;
	commentCount: number | null;
	commentCountDifference: number | null;
	likeCount: number | null;
	likeCountDifference: number | null;
	mylistCount: number | null;
	mylistCountDifference: number | null;
	item: RankingItem;
};

export type RankingBoardSummary = {
	id: string;
	genre: string;
	type: RankingBoardType;
	createdAt: number;
};

export type RankingBoard = RankingBoardSummary & {
	previousId: string | null;
	entries: RankingEntry[];
};

export type RankingBoardList = {
	type: RankingBoardType;
	limit: number;
	offset: number;
	count: number;
	boards: RankingBoardSummary[];
};

export type RankingGenre = {
	siteId: RankingSiteId;
	genreId: RankingGenreId;
	// YouTubeは取得が1日1回なので、毎時が無い。
	boardTypes: RankingBoardType[];
};

export const rankingGenres: RankingGenre[] = [{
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

export function findRankingGenre(siteId: string, genreId: string): RankingGenre | undefined {
	return rankingGenres.find((genre) => genre.siteId === siteId && genre.genreId === genreId);
}

export function getRankingGenreTitle(siteId: RankingSiteId, genreId: RankingGenreId): string {
	return `${i18n.ts._otomadSite._ranking._sites[siteId]} ${i18n.ts._otomadSite._ranking._genres[genreId]}`;
}

// ボードのIDの形から、種別を判定する。
// 毎時：2026-12-06T18、日間：2026-12-06、週間：2026-W49
export function getRankingBoardType(boardId: string): RankingBoardType | null {
	if (/^\d{4}-\d{2}-\d{2}T\d{2}$/.test(boardId)) return "hourly";
	if (/^\d{4}-\d{2}-\d{2}$/.test(boardId)) return "daily";
	if (/^\d{4}-W\d{2}$/.test(boardId)) return "weekly";
	return null;
}

export function formatRankingBoardId(boardId: string): string {
	const type = getRankingBoardType(boardId);
	if (type === "hourly") return `${boardId.slice(0, 10).replaceAll("-", "/")} ${boardId.slice(11)}:00`;
	if (type === "daily") return boardId.replaceAll("-", "/");
	if (type === "weekly") return i18n.tsx._otomadSite._ranking.weeklyBoardLabel({ year: boardId.slice(0, 4), week: String(Number(boardId.slice(6))) });
	return boardId;
}

// 404（ボードが無い）は、nullとして返す。
async function request<Body>(path: string): Promise<Body | null> {
	const response = await window.fetch(`${rankingApiUrl}${path}`);
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`ranking api responded with status ${response.status}`);

	return ((await response.json()) as { body: Body }).body;
}

export function fetchLatestRankingBoard(siteId: RankingSiteId, genreId: RankingGenreId, type: RankingBoardType): Promise<RankingBoard | null> {
	return request<RankingBoard>(`/sites/${siteId}/genres/${genreId}/boards/latest?type=${type}`);
}

export function fetchRankingBoard(siteId: RankingSiteId, genreId: RankingGenreId, boardId: string): Promise<RankingBoard | null> {
	return request<RankingBoard>(`/sites/${siteId}/genres/${genreId}/boards/${encodeURIComponent(boardId)}`);
}

// 新しい順に、直近のボードの一覧を返す。
export function fetchRankingBoardList(siteId: RankingSiteId, genreId: RankingGenreId, type: RankingBoardType, limit = 100): Promise<RankingBoardList | null> {
	return request<RankingBoardList>(`/sites/${siteId}/genres/${genreId}/boards?type=${type}&limit=${limit}`);
}
