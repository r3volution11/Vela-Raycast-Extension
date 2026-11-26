// Choosing Vela or Vela Dev. Shown only once Vela Dev is available
// (installed, and seen running: src/lib/target.ts), so only people working
// on Vela ever see it. Every command uses the choice.

import { Form, List } from "@raycast/api";
import { APPS, targetForChoice, type AppChoice } from "../lib/target";

interface AppPickerProps {
  value: AppChoice;
  onChange: (choice: AppChoice) => void;
}

/** Search Conversations' search bar dropdown. */
export function AppDropdown(props: AppPickerProps) {
  return (
    <List.Dropdown
      tooltip="Vela or Vela Dev"
      value={props.value}
      onChange={(value) => props.onChange(targetForChoice(value).choice)}
    >
      {APPS.map((app) => (
        <List.Dropdown.Item key={app.choice} title={app.name} value={app.choice} />
      ))}
    </List.Dropdown>
  );
}

/** Send Message's App field: the same choice. */
export function AppField(props: AppPickerProps) {
  return (
    <Form.Dropdown
      id="app"
      title="App"
      value={props.value}
      onChange={(value) => props.onChange(targetForChoice(value).choice)}
      info="Vela Dev is Vela's development build. Search Conversations and the other commands use the same choice."
    >
      {APPS.map((app) => (
        <Form.Dropdown.Item key={app.choice} title={app.name} value={app.choice} />
      ))}
    </Form.Dropdown>
  );
}
