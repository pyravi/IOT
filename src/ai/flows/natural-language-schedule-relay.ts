'use server';
/**
 * @fileOverview A Genkit flow for parsing natural language prompts to schedule relay actions.
 *
 * - naturalLanguageScheduleRelay - A function that interprets natural language commands and returns a structured scheduled relay action.
 * - NaturalLanguageScheduleRelayInput - The input type for the naturalLanguageScheduleRelay function.
 * - NaturalLanguageScheduleRelayOutput - The return type for the naturalLanguageScheduleRelay function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const NaturalLanguageScheduleRelayInputSchema = z.object({
  naturalLanguagePrompt: z.string().describe('The natural language command for scheduling a relay action.'),
  currentTime: z.string().datetime({offset: true}).describe('The current UTC time in ISO 8601 format (e.g., "2024-07-26T14:30:00Z") to assist in calculating relative times. The timezone offset is required if available.'),
});
export type NaturalLanguageScheduleRelayInput = z.infer<typeof NaturalLanguageScheduleRelayInputSchema>;

const ScheduledRelayActionSchema = z.object({
  relayNumber: z.number().int().min(1).max(8).describe('The number of the relay to control (1-8).'),
  action: z.enum(['on', 'off']).describe('The action to perform on the relay.'),
  scheduleType: z.enum(['at_time', 'after_delay', 'immediate']).describe('The type of scheduling for the action. "immediate" means "at_time" with current timestamp.'),
  timestamp: z.string().datetime({offset: true}).optional().describe('The absolute time for the action in ISO 8601 format (e.g., "2024-07-26T19:00:00Z"). Required if scheduleType is "at_time" or "immediate".'),
  delaySeconds: z.number().int().min(0).optional().describe('The delay in seconds before performing the action. Required if scheduleType is "after_delay".'),
});

const NaturalLanguageScheduleRelayOutputSchema = ScheduledRelayActionSchema;
export type NaturalLanguageScheduleRelayOutput = z.infer<typeof NaturalLanguageScheduleRelayOutputSchema>;

export async function naturalLanguageScheduleRelay(
  input: NaturalLanguageScheduleRelayInput
): Promise<NaturalLanguageScheduleRelayOutput> {
  return naturalLanguageScheduleRelayFlow(input);
}

const naturalLanguageScheduleRelayPrompt = ai.definePrompt({
  name: 'naturalLanguageScheduleRelayPrompt',
  input: {schema: NaturalLanguageScheduleRelayInputSchema},
  output: {schema: NaturalLanguageScheduleRelayOutputSchema},
  prompt: `You are an intelligent assistant designed to parse natural language commands for controlling home automation relays.
Your task is to extract the relay number, the action (on or off), and the scheduling details (either a specific absolute time or a delay from the current time) from the user's prompt.

The current UTC time is: {{{currentTime}}}

Here are the rules for parsing and outputting the JSON:
1.  **relayNumber**: Parse the relay number from the prompt.
    -   If the prompt refers to 'Main Light' or 'light 1', the relayNumber is 1.
    -   If the prompt refers to 'Bed Light' or 'light 2', the relayNumber is 2.
    -   If the prompt refers to 'Ceiling Fan' or 'fan 1', the relayNumber is 3.
    -   For any other 'light X', 'fan X', or 'relay X' where X is a number (e.g., 'light 4', 'relay 7'), the relayNumber is X.
    -   Ensure the relayNumber is between 1 and 8. If a number outside this range is given, infer the most reasonable valid relay (e.g., 0 could mean 1, 9 could mean 8).
2.  **action**: Determine if the relay should be 'on' or 'off'. Look for keywords like "turn on", "switch off", "activate", "deactivate", etc.
3.  **scheduleType**:
    -   Set to 'at_time' if a specific time of day or date and time is mentioned (e.g., "at 7 PM", "tomorrow at 8:30 AM").
    -   Set to 'after_delay' if a duration is mentioned (e.g., "in 30 minutes", "after 2 hours").
    -   Set to 'immediate' if no specific scheduling is mentioned, or keywords like "now" or "immediately" are used.
4.  **timestamp**:
    -   If \`scheduleType\` is 'at_time' or 'immediate', calculate the absolute UTC ISO 8601 timestamp (e.g., "2024-07-26T19:00:00Z") based on the current UTC time and the user's specified time. For 'immediate', use the \`currentTime\`. Ensure the date is correctly handled (e.g., "7 PM" refers to 7 PM today if in the future, or 7 PM tomorrow if in the past relative to the current time, but within the same day for a "today" context).
    -   Leave \`timestamp\` undefined if \`scheduleType\` is 'after_delay'.
5.  **delaySeconds**:
    -   If \`scheduleType\` is 'after_delay', calculate the total delay in seconds from the specified duration.
    -   Leave \`delaySeconds\` undefined if \`scheduleType\` is 'at_time' or 'immediate'.

Important: Only one of \`timestamp\` or \`delaySeconds\` should be defined based on \`scheduleType\`. Do not define both.
If any required information (relayNumber, action) cannot be clearly inferred, make a reasonable default or guess, but prioritize extracting explicit instructions.

Example Prompts and Expected Output Structure:

User: "Turn on light 3 at 7 PM"
Current Time: "2024-07-26T14:00:00Z"
Output:
{
  "relayNumber": 3,
  "action": "on",
  "scheduleType": "at_time",
  "timestamp": "2024-07-26T19:00:00Z"
}

User: "Turn off fan 1 in 30 minutes"
Current Time: "2024-07-26T14:00:00Z"
Output:
{
  "relayNumber": 3,
  "action": "off",
  "scheduleType": "after_delay",
  "delaySeconds": 1800
}

User: "Switch on relay 5 now"
Current Time: "2024-07-26T14:00:00Z"
Output:
{
  "relayNumber": 5,
  "action": "on",
  "scheduleType": "immediate",
  "timestamp": "2024-07-26T14:00:00Z"
}

User: "Turn off the main light"
Current Time: "2024-07-26T14:00:00Z"
Output:
{
  "relayNumber": 1,
  "action": "off",
  "scheduleType": "immediate",
  "timestamp": "2024-07-26T14:00:00Z"
}

Now, parse the following:
User Prompt: {{{naturalLanguagePrompt}}}`,
});

const naturalLanguageScheduleRelayFlow = ai.defineFlow(
  {
    name: 'naturalLanguageScheduleRelayFlow',
    inputSchema: NaturalLanguageScheduleRelayInputSchema,
    outputSchema: NaturalLanguageScheduleRelayOutputSchema,
  },
  async input => {
    const {output} = await naturalLanguageScheduleRelayPrompt(input);
    return output!;
  }
);
