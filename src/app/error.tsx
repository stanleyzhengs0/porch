"use client";
import { Notice } from "@/components/notice";

// Any error the page throws, Postgres down most likely. Next answers 500 and never sends the error's text in production.
export default function ErrorScreen() {
  return (
    <>
      <title>Something went wrong</title>
      <Notice title="Something went wrong." line="Try again in a minute." />
    </>
  );
}
