/**
 * Utility to convert Standard Markdown to Slack's 'mrkdwn' format.
 * 
 * Microsoft Copilot Studio returns standard CommonMark/Markdown (e.g., **bold**).
 * Slack uses a proprietary 'mrkdwn' format (e.g., *bold*).
 */

export function convertMarkdownToSlack(text) {
    if (!text) return text;

    let slackText = text;

    // 1. Convert Links: [text](url) -> <url|text>
    // This is strictly for Slack's format
    slackText = slackText.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<$2|$1>');

    // 2. Convert Bold: **text** -> *text*
    // Use non-greedy matcher for content to handle multiple bold sections on one line
    const BOLD_PLACEHOLDER = ''; 
    slackText = slackText.replace(/\*\*([\s\S]+?)\*\*/g, `${BOLD_PLACEHOLDER}$1${BOLD_PLACEHOLDER}`);
    
    // Also handle __bold__ -> *bold*
    slackText = slackText.replace(/__([\s\S]+?)__/g, `${BOLD_PLACEHOLDER}$1${BOLD_PLACEHOLDER}`);

    // 3. Convert Italic: *text* -> _text_
    slackText = slackText.replace(/\*([^*]+)\*/g, '_$1_');

    // 4. Restore Bold
    slackText = slackText.replace(new RegExp(BOLD_PLACEHOLDER, 'g'), '*');

    // 5. Convert Headers: # Text -> *Text*
    // Allow for optional leading whitespace
    slackText = slackText.replace(/^\s*(#{1,6})\s+(.+)$/gm, '*$2*');

    // 6. Convert Strikethrough: ~~text~~ -> ~text~
    slackText = slackText.replace(/~~([^~]+)~~/g, '~$1~');

    return slackText;
}
