// not Bend: exercise the published HTML input to the editorial desk, not shipping policy.
import { expect, test } from "bun:test";
import { previousIssueArticles } from "../engine/html_utils";

const lead = '<h3 class="story-title">Grove</h3><a href="https://example.org/grove">G</a>';
const river = '<h3 class="story-title">River</h3><a href="https://example.org/river">R</a>';
const both = ["- Lead: Grove — https://example.org/grove", "- Second: River — https://example.org/river"];

test("source names cannot move an article, even when they name another section", () => {
  for (const name of ["second", "fukan", "lead-companion", "news"]) {
    const html =
      `<article id="lead" data-source-id="${name}">${lead}</article>` +
      `<article id="second" data-source-id="news2">${river}</article>`;
    expect(previousIssueArticles(html)).toEqual(both);
  }
});

test("only real attributes of the published article identify its title and references", () => {
  const html = `<!-- <article id="lead">${river}</article> -->
    <section id = 'lead' data-info='id="second"'>
      <h2 data-class="story-title">Draft</h2><a data-href="https://example.org/draft">D</a>
      ${lead}
    </section><aside>${river}</aside><article id=second>${river}</article>`;
  expect(previousIssueArticles(html)).toEqual(both);
});

test("links return to their containing article after a nested section ends", () => {
  const html = `<section id="second">${river}<article id="lead">${lead}</article>
    <a href="https://example.org/outer">O</a></section><aside><a href="https://example.org/aside">A</a></aside>`;
  expect(previousIssueArticles(html)).toEqual([
    "- Second: River — https://example.org/river, https://example.org/outer",
    "- Lead: Grove — https://example.org/grove",
  ]);
});

test("inline emphasis preserves word boundaries and decodes entities exactly once", () => {
  const html = `<article id="lead"><span class="story-kicker">One &amp; Two</span>
    <h2 class="story-title"><em>街道</em>開通 &amp;amp; A &amp; B</h2>
    <a href="https://example.org/path?a=1&amp;b=2">A</a></article>`;
  expect(previousIssueArticles(html)).toEqual(["- Lead (One & Two): 街道開通 &amp; A & B — https://example.org/path?a=1&b=2"]);
});

test("first section wins; hidden examples and footer links are not sources", () => {
  const html = `<template><article id="lead">${river}</article></template>
    <article id="lead">${lead}<footer>${river}</footer></article>
    <article id="lead">${river}</article><section id="second"></section>`;
  expect(previousIssueArticles(html)).toEqual(["- Lead: Grove — https://example.org/grove"]);
});

test("social subdomains and exact repeats do not spend one of the three source slots", () => {
  const urls = ["https://m.x.com/a", "https://a.example/p", "https://a.example/p", "https://b.example", "https://c.example", "https://d.example"];
  const links = urls.map((url) => `<a href="${url}">source</a>`).join("");
  expect(previousIssueArticles(`<article id="lead"><h4 class="story-title">A</h4>${links}</article>`)).toEqual([
    "- Lead: A — https://a.example/p, https://b.example, https://c.example",
  ]);
});
