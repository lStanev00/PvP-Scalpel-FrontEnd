export type Bracket = "2v2" | "3v3" | "rbg" | "shuffle" | "blitz";

export type BracketKey =
    | "2v2"
    | "3v3"
    | "rbg"
    | `shuffle-${string}`
    | `blitz-${string}`;

export interface Warband {
    members: WarbandCharacter[];
}

export interface WarbandCharacter {
    _id: string;
    id: string;
    blizID: number;
    name: string;
    playerRealm: PlayerRealm;
    class: CharacterClass;
    activeSpec: CharacterSpec | null;
    rating: CharacterRating;
    achieves: CharacterAchievements;
    media?: CharacterMedia;
    server: string;
    lastLogin: number;
    search: string;
}

export interface PlayerRealm {
    name: string;
    slug: string;
}

export interface CharacterClass {
    _id: number;
    id: string;
    name: string;
    media: string;
}

export interface CharacterSpec {
    _id: number;
    name: string;
    media: string;
    role: "tank" | "healer" | "damage";
}

export interface CharacterRating {
    "2v2": BracketRating;
    "3v3": BracketRating;
    rbg: BracketRating;

    [key: `shuffle-${string}`]: BracketRating | undefined;
    [key: `blitz-${string}`]: BracketRating | undefined;
}

export interface BracketRating {
    _id?: string;
    currentSeason: CurrentSeason;
    record: number;
}

export interface CurrentSeason {
    rating: number;
    title?: {
        media: string;
    };
    seasonMatchStatistics?: MatchStatistics;
    weeklyMatchStatistics?: MatchStatistics;
}

export interface MatchStatistics {
    played: number;
    won: number;
    lost: number;
}

export interface CharacterAchievements {
    points: number;
    "2s"?: Achievement;
    "3s"?: Achievement;
    solo?: Achievement;
    RBG?: BattlegroundAchievements;
    Blitz?: BattlegroundAchievements;
}

export interface BattlegroundAchievements {
    XP?: Achievement;
    WINS?: Achievement;
}

export interface Achievement {
    id: string;
    fetchedAt: number;
    href: string;
    name: string;
    description: string;
    media: string;
}

export interface CharacterMedia {
    avatar: string;
    banner: string;
    charImg: string;
}