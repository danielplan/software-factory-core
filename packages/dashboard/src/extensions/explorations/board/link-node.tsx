// A web page Doodle put on the board: the link's card (its preview, or the
// photo of the page with Open the page) and a line on what to look at there.

import type { NodeProps } from "@xyflow/react";

import { Frame } from "./frame";
import { LinkBody } from "./mine/link-card";
import type { ThingNode } from "./nodes";

export function LinkNode({ data }: NodeProps<ThingNode>) {
  const { thing, page } = data;
  if (thing.kind !== "link") return null;
  const picture = (file: string) =>
    `/api/kobble/explorations/picture?id=${encodeURIComponent(page.exploration.id)}&name=${encodeURIComponent(file)}`;
  return (
    <Frame data={data}>
      {thing.lookFor && (
        <p className="text-[12.5px] leading-[1.45] text-muted-foreground">
          {thing.lookFor}
        </p>
      )}
      <div className="nodrag">
        <LinkBody item={thing} picture={picture} />
      </div>
    </Frame>
  );
}
