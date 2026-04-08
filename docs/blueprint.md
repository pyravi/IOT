# **App Name**: Circuit Commander

## Core Features:

- Real-time Relay Control: User interface with toggles for each of the 8 relays, allowing instant activation or deactivation and visual feedback of their current state.
- Connection Status Monitor: Displays the live connection status to the ESP32 controller (or MQTT broker), indicating whether the device is connected, disconnecting, or offline.
- Configurable Device Settings: Provides a dedicated section for users to configure essential parameters such as the MQTT Broker IP address and Port for seamless device communication.
- Action and Event Log: A console-like display that provides a chronological record of all user actions (e.g., relay toggles), device responses, and system events in real-time.
- AI-powered Scheduling Tool: An input field where users can use natural language prompts (e.g., 'Turn on light 3 at 7 PM,' 'Turn off fan 1 in 30 minutes') to schedule relay actions. An LLM tool interprets these prompts and creates executable scheduled tasks.

## Style Guidelines:

- Color scheme: Dark. Emphasizes the technical nature of device control, providing clear contrast for interactive elements against a deep background. Derived from the requested Flutter app's dark theme.
- Primary color: Deep Teal (#22A899). This vibrant, technical hue, derived from the Flutter `Colors.tealAccent` request, highlights active states and key actions, offering a fresh, modern feel.
- Background color: Dark Slate Green (#121716). A very dark background with a subtle teal tint, inspired by the Flutter app's `scaffoldBackgroundColor`, designed for reduced eye strain and to make interactive elements pop.
- Accent color: Bright Sky Blue (#4FC8EE). Analogous to the primary, this energetic blue is used for secondary interactive elements, providing clear differentiation and an added layer of visual interest.
- Headlines and body text: 'Inter' (sans-serif). A modern, highly legible sans-serif chosen for its objective and neutral appearance, ensuring clarity across all control and informational displays.
- Code and log text: 'Source Code Pro' (monospace sans-serif). Applied to the event log for a clean, consistent, and easily readable display of technical messages and timestamps.
- Use functional, clear, and modern outline icons. Icons for relays should visually represent their function where applicable (e.g., lightbulb for light, fan icon for fan) for intuitive control.
- Adopt a grid-based responsive layout for relay controls, ensuring optimal display and interaction across various device sizes. The log console will be a fixed-height, scrollable panel.