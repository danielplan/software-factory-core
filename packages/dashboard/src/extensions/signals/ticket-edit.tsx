// Editing a ticket in place: its title, its text and the group it is in. A
// ticket a person edited is theirs: Sieve only adds signals to it after that.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { PillButton } from "./sieve-bits";

export function TicketEdit({
  group,
  topics,
  onSave,
  onDone,
}: Readonly<{
  group: SortGroup;
  topics: string[];
  onSave: (title: string, detail: string, topic: string) => Promise<boolean>;
  onDone: () => void;
}>) {
  const t = useTranslation().t;
  const [title, setTitle] = useState(group.title);
  const [detail, setDetail] = useState(group.detail);
  const [topic, setTopic] = useState(group.topic ?? "");
  const [saving, setSaving] = useState(false);
  const save = () => {
    setSaving(true);
    void onSave(title, detail, topic).then((saved) => {
      setSaving(false);
      if (saved) onDone();
    });
  };
  const list = `${group.id}-groups`;
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <label className="grid gap-1 text-[12px] font-semibold text-label">
        {t("signals.sieve.editTitle")}
        <Input
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
        />
      </label>
      <label className="grid gap-1 text-[12px] font-semibold text-label">
        {t("signals.sieve.editText")}
        <Textarea
          rows={6}
          value={detail}
          onChange={(event) => {
            setDetail(event.target.value);
          }}
        />
      </label>
      <GroupField
        list={list}
        topics={topics}
        value={topic}
        onChange={setTopic}
      />
      <div className="flex gap-1.5">
        <PillButton
          tone="blue"
          busy={saving}
          disabled={!title.trim()}
          onClick={save}
        >
          {t("signals.sieve.save")}
        </PillButton>
        <PillButton tone="outline" onClick={onDone}>
          {t("signals.sieve.cancel")}
        </PillButton>
      </div>
    </form>
  );
}

function GroupField({
  list,
  topics,
  value,
  onChange,
}: Readonly<{
  list: string;
  topics: string[];
  value: string;
  onChange: (value: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <label className="grid gap-1 text-[12px] font-semibold text-label">
      {t("signals.sieve.editGroup")}
      <Input
        list={list}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      <datalist id={list}>
        {topics.map((one) => (
          <option key={one} value={one} />
        ))}
      </datalist>
    </label>
  );
}
