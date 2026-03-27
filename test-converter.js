
import { convertMarkdownToSlack } from './src/utils/markdown-converter.js';

const testCases = [
    '# Main Header',
    '## Sub-Header',
    '**This is bold text** showing emphasis.',
    'This is italic *text*.',
    'Mixed **bold** and *italic*.',
    '[Google](https://google.com)'
];

console.log('--- Testing Markdown Conversion ---');
testCases.forEach(input => {
    const output = convertMarkdownToSlack(input);
    console.log(`Input:  ${input}`);
    console.log(`Output: ${output}`);
    console.log('---');
});
