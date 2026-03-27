import { convertMarkdownToSlack } from './markdown-converter.js';

/**
 * Utility to convert Adaptive Cards to Slack Blocks
 * 
 * This is a simplified converter that handles common Adaptive Card elements
 * and maps them to their Slack Block Kit equivalents.
 */

/**
 * Transforms an Adaptive Card JSON object into an array of Slack Blocks
 * 
 * @param {Object} adaptiveCard - The Adaptive Card JSON object
 * @returns {Array} Array of Slack Block objects
 */
export function transformAdaptiveCardToBlocks(adaptiveCard) {
    if (!adaptiveCard || !adaptiveCard.body) {
        return [];
    }

    const blocks = [];
    const body = adaptiveCard.body;
    const actions = adaptiveCard.actions || [];

    // Process body elements
    body.forEach(element => {
        const block = convertElementToBlock(element);
        if (Array.isArray(block)) {
             blocks.push(...block);
        } else if (block) {
            blocks.push(block);
        }
    });

    // Process actions
    if (actions.length > 0) {
        const actionElements = [];
        
        actions.forEach((action, index) => {
            const slackAction = convertActionToElement(action, index);
            if (slackAction) {
                actionElements.push(slackAction);
            }
        });

        if (actionElements.length > 0) {
            blocks.push({
                type: 'actions',
                elements: actionElements
            });
        }
    }

    return blocks;
}

/**
 * Converts a single Adaptive Card element to a Slack Block
 */
function convertElementToBlock(element) {
    switch (element.type) {
        case 'TextBlock':
            return {
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: convertTextStyles(element.text, element.weight, element.size)
                }
            };
            
        case 'Image':
            return {
                type: 'image',
                image_url: element.url,
                alt_text: element.altText || 'Image'
            };
            
        case 'FactSet':
            // Convert FactSet to Section with fields (max 10 fields per section)
            // If more than 10 facts, we'd theoretically need multiple sections, 
            // but for simplicity we'll just truncate or take first 10 for now.
            const fields = element.facts.map(fact => ({
                type: 'mrkdwn',
                text: `*${convertMarkdownToSlack(fact.title)}*\n${convertMarkdownToSlack(fact.value)}`
            })).slice(0, 10);
            
            return {
                type: 'section',
                fields: fields
            };
            
        case 'Container':
            // Recursive handling for Container
            if (!element.items || !Array.isArray(element.items)) return null;
            return element.items.map(item => convertElementToBlock(item)).flat().filter(b => b);
            
        case 'ColumnSet':
             // Flatten columns into sequential blocks
             if (!element.columns || !Array.isArray(element.columns)) return null;
             return element.columns
                .map(col => col.items ? col.items.map(item => convertElementToBlock(item)) : [])
                .flat(2)
                .filter(b => b);

        case 'Input.Text':
        case 'Input.Number':
            // Slack messages don't support inline text inputs (only modals do). 
            // We render a placeholder to show the field exists.
            return {
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: `*${element.label || element.placeholder || 'Input'}*\n_(Text input not supported in Slack messages)_`
                }
            };
            
        case 'Input.Date':
            return {
                type: 'section',
                text: {
                     type: 'mrkdwn',
                     text: `*${element.label || element.placeholder || 'Select Date'}*`
                },
                accessory: {
                    type: 'datepicker',
                    initial_date: element.value,
                    placeholder: {
                        type: 'plain_text',
                        text: 'Select a date'
                    },
                    action_id: element.id || `date_${Date.now()}_${Math.floor(Math.random() * 1000)}`
                }
            };

        case 'Input.Time':
            return {
                type: 'section',
                text: {
                     type: 'mrkdwn',
                     text: `*${element.label || element.placeholder || 'Select Time'}*`
                },
                accessory: {
                    type: 'timepicker',
                    initial_time: element.value,
                    placeholder: {
                        type: 'plain_text',
                        text: 'Select a time'
                    },
                    action_id: element.id || `time_${Date.now()}_${Math.floor(Math.random() * 1000)}`
                }
            };
            
        case 'Input.ChoiceSet':
             // Convert to section with static_select (dropdown)
             // Slack static_select options must have text and value
             const options = element.choices ? element.choices.map(choice => ({
                 text: {
                     type: 'plain_text',
                     text: choice.title || choice.value
                 },
                 value: choice.value
             })) : [];
             
             if (options.length === 0) return null;

             return {
                 type: 'section',
                 text: {
                     type: 'mrkdwn',
                     text: `*${element.label || element.placeholder || 'Select'}*`
                 },
                 accessory: {
                     type: 'static_select',
                     placeholder: {
                         type: 'plain_text',
                         text: element.placeholder || 'Select an item'
                     },
                     options: options,
                     action_id: element.id || `input_choice_${Date.now()}_${Math.floor(Math.random() * 1000)}`
                 }
             };

        case 'Input.Toggle':
            // Render as a checkbox (Actions block would be better but we are returning single block or list)
            // Section with overflow or button? 
            // Let's use a section with a checkbox accessory if possible.
            // Actually 'checkboxes' element block exists.
            return {
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: `*${element.title || element.label || 'Toggle'}*`
                },
                accessory: {
                    type: 'checkboxes',
                    options: [
                        {
                            text: {
                                type: 'mrkdwn',
                                text: element.title || 'Yes'
                            },
                            value: element.valueOn || 'true'
                        }
                    ],
                    action_id: element.id || `toggle_${Date.now()}_${Math.floor(Math.random() * 1000)}`
                }
            };

        default:
            return null;
    }
}

/**
 * Converts an Adaptive Card Action to a Slack Block Element
 */
function convertActionToElement(action, index = 0) {
    switch (action.type) {
        case 'Action.OpenUrl':
            return {
                type: 'button',
                text: {
                    type: 'plain_text',
                    text: action.title || 'Open Link'
                },
                url: action.url
            };
            
        case 'Action.Submit':
            // Submit actions in Slack require a value/action_id
            return {
                type: 'button',
                text: {
                    type: 'plain_text',
                    text: action.title || 'Submit'
                },
                value: action.data ? JSON.stringify(action.data) : 'submit',
                action_id: `adaptive_submit_${Date.now()}_${Math.floor(Math.random() * 10000)}_${index}`
            };
            
        default:
            return null;
    }
}

/**
 * Helper to apply basic markdown styles
 */
function convertTextStyles(text, weight, size) {
    // First, convert any existing markdown in the text
    let converted = convertMarkdownToSlack(text);
    
    if (weight === 'Bolder') {
        converted = `*${converted}*`;
    }

    if (size === 'Large' || size === 'ExtraLarge') {
        converted = `*${converted}*`; // Slack doesn't support headers well in sections except just bold
    }
    
    return converted;
}
