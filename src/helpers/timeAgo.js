export default function timeAgo(updatedAt) {
    const updatedTime = new Date(updatedAt).getTime();
    const now = Date.now();
    const diff = now - updatedTime;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return false;
    if (hours > 0) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    if (minutes > 0) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
    if (seconds < 2) return "just now";
    return `${seconds} seconds ago`;
}

export function isOlderThan5Minutes(updatedAt) {
    const updatedTime = new Date(updatedAt).getTime();
    const now = Date.now();
    const diff = now - updatedTime;
    return diff >= 5 * 60 * 1000;
}
