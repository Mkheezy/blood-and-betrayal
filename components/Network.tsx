"use client";
import { useState } from "react";
import { ReactFlow, Background, Controls } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { records } from "@/lib/model";
import { connections } from "@/lib/relationships";
import { Label, Source } from "./Shared";
export function Network() {
  const [id, set] = useState("marikana"),
    [selected, select] = useState("case");
  const r = records.find((r) => r.id === id)!;
  const links = connections(r);
  const items = [
      {
        id: "case",
        name: r.title,
        kind: "Case",
        description: r.body,
        relation: "Case record",
        context: r.category,
        date: r.date,
        source: r.source,
        url: r.url,
      },
      ...links,
    ],
    current = items.find((n) => n.id === selected) || items[0];
  const nodes = items.map(({ id: key, name }, i) => ({
    id: key,
    position: i
      ? { x: 350, y: (i - 1) * 92 }
      : { x: 0, y: (links.length - 1) * 46 },
    data: { label: name },
    style: {
      width: 195,
      color: "#eee9de",
      background: key === selected ? "#572329" : "#282a25",
      border: "1px solid #827e70",
      fontSize: 13,
      padding: 12,
    },
  }));
  const edges = links.map((l) => ({
    id: "link-" + l.id,
    source: "case",
    target: l.id,
    label: l.relation,
    animated: selected === l.id,
  }));
  return (
    <>
      <label className="topic">
        Investigation
        <select
          value={id}
          onChange={(e) => {
            set(e.target.value);
            select("case");
          }}
        >
          {records.map((v) => (
            <option value={v.id} key={v.id}>
              {v.title}
            </option>
          ))}
        </select>
      </label>
      <div className="network-box">
        <ReactFlow
          key={id}
          nodes={nodes}
          edges={edges}
          fitView
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          onNodeClick={(_, n) => select(n.id)}
          onEdgeClick={(_, e) => select(e.target)}
        >
          <Background color="#45473f" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <div className="chipline">
        {items.map((n) => (
          <button
            className="toolbar-button"
            key={n.id}
            aria-pressed={selected === n.id}
            onClick={() => select(n.id)}
          >
            {n.name}
          </button>
        ))}
      </div>
      <section className="screen-note">
        <Label>{current.kind}</Label>
        <h2>{current.name}</h2>
        <p>{current.description}</p>
        <dl>
          <dt>Relationship</dt>
          <dd>{current.relation}</dd>
          <dt>Period</dt>
          <dd>{current.date}</dd>
          <dt>Legal context</dt>
          <dd>{current.context}</dd>
          <dt>Evidence status</dt>
          <dd>Source-attributed historical context</dd>
        </dl>
        <Source url={current.url}>{current.source}</Source>
      </section>
    </>
  );
}
