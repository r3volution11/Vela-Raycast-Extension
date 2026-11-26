// Send Message: choose a channel you're in or a private conversation
// (mentions and unread first) and send with Vela's `send message`. Once
// Vela Dev is available, an App field shows which Vela it sends with, and
// switches it, as Search Conversations' dropdown does.

import { Form, type LaunchProps } from "@raycast/api";
import { AppField } from "./components/app-picker";
import { MessageForm } from "./components/MessageForm";
import { ProblemForm } from "./components/problem";
import { useVela } from "./hooks/useVela";
import { notInstalledProblem, notRunningProblem } from "./lib/problems";
import { problemOf } from "./vela/bridge";

export default function SendMessage(props: LaunchProps<{ draftValues: Form.Values }>) {
  const { target, devAvailable, choose, data, isLoading, error, revalidate } = useVela();
  const appField = devAvailable ? <AppField value={target.choice} onChange={choose} /> : undefined;

  const problem = error
    ? problemOf(error, target, "list")
    : data?.status === "notRunning"
      ? notRunningProblem(target.name)
      : data?.status === "notInstalled"
        ? notInstalledProblem(target.name)
        : undefined;
  if (problem) {
    return (
      <ProblemForm problem={problem} target={target} onRetry={revalidate} isLoading={isLoading}>
        {appField}
      </ProblemForm>
    );
  }
  return (
    <MessageForm
      target={target}
      appField={appField}
      primary="send"
      conversations={data?.status === "ok" ? data.conversations : []}
      isLoading={isLoading}
      enableDrafts
      draftValues={props.draftValues}
    />
  );
}
