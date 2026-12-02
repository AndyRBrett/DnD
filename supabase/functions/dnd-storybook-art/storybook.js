// The campaign storybook: the campaign history laid out as a book, one page
// per chapter ("## <date> — <title>" headings, as "Write tonight's chapter"
// adds them), with the story, its open threads and the people met. Used by
// the app (app.js) and, as an identical copy at
// supabase/functions/dnd-storybook-art/storybook.js, by the paid picture
// service, which paints only chapters it reads from the history itself.
// Nothing here calls anything or costs anything.

// The chapters, oldest first: { date, title, story: [paragraphs], threads, people }.
// Text before the first chapter is left out (it's notes, not a chapter).
export function bookChapters(history) {
  const text = String(history ?? "").replace(/\r/g, "");
  const chapters = [];
  for (const part of text.split(/^(?=## )/m)) {
    if (!part.startsWith("## ")) continue;
    const [heading, ...lines] = part.split("\n");
    const [date, ...rest] = heading.replace(/^##\s*/, "").trim().split(/\s+[—–-]\s+/);
    const chapter = { date: rest.length ? date.trim() : "", title: (rest.length ? rest.join(" — ") : date).trim(), story: [], threads: [], people: [] };
    let list = null;
    for (const block of lines.join("\n").split(/\n\s*\n/).map(entry => entry.trim()).filter(Boolean)) {
      const label = block.match(/^(open threads|people and places)\s*:\s*/i);
      if (label) list = /^open/i.test(label[1]) ? chapter.threads : chapter.people;
      const items = (label ? block.slice(label[0].length) : block).split("\n").map(line => line.trim()).filter(Boolean);
      if (label || (list && items.every(line => /^[-*•] /.test(line)))) {
        list.push(...items.map(line => line.replace(/^[-*•]\s+/, "")));
        continue;
      }
      list = null;
      chapter.story.push(items.join(" "));
    }
    if (chapter.title || chapter.story.length) chapters.push(chapter);
  }
  return chapters;
}

// What the paid picture service is asked to paint for a chapter. The same
// chapter always gives the same words, so it's painted once (an edited
// chapter is a new picture).
export function artPrompt(chapter) {
  const story = (chapter?.story ?? []).join(" ").replace(/\s+/g, " ").trim();
  const scene = story.length > 600 ? story.slice(0, 600).replace(/\s+\S*$/, "") + "…" : story;
  return "A painted illustration for a chapter of a fantasy adventure storybook, titled \"" + String(chapter?.title ?? "").slice(0, 120)
    + "\". The scene: " + scene + " Rich watercolour and ink, like a classic illustrated fantasy novel, dramatic light, "
    + "no text, no letters, no words, no captions.";
}

// A short fingerprint of what a chapter's picture would paint (FNV-1a of
// artPrompt). The app sends it with a picture request, and the picture
// service answers only when the saved history's chapter matches, so an
// edited, unsaved chapter is never shown or painted as another one.
export function chapterSign(chapter) {
  let hash = 0x811c9dc5;
  for (const char of artPrompt(chapter)) hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193) >>> 0;
  return hash.toString(36);
}
