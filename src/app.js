import { recommend, coachingPrompt, partyPrompt, characterAbilities, withoutSpent } from "./scene-options.js";
import { createMusic } from "./music.js";
import { castVoice, nameHash } from "./cast.js";
import { bookChapters, chapterSign } from "./storybook.js";
import { BOSS, bossScene, parseBoss, bossCandidates, bossTitle, parseDeathSave, deathBefore, DEATH_WORDS, dyingNow, heartRate, blessMax, blessPost, parseBless, blessTargets, blessWaiting, keepBless, blessedBy, blessRoll, withBless, blessedDeathSave, fightLogText, blastOf, blastLabel, blastSquares, blastLine, blastVictims, parseBlast } from "./gamenight.js";
import { MERCHANT_MOODS, merchantMood, merchantName, PATIENCE, newDeal, haggle, gp, merchantLine, merchantPrompt, merchantScene, dealScene, parseMerchant, haggleRoll, MERCHANT_TABLE_LIMIT, NPC_TABLE_LIMIT, npcPrompt, npcScene, parseNpcTalk, npcTalkAdd, riddleScene, hintScene, solvedScene, riddleNow, RIDDLES, builtInRiddle, riddlePrompt, balladScene, parseBallad, balladPrompt, builtInBallad } from "./gamenight.js";
import { fightSkyCard, naturalRoll, cinematicLine, cinematicTitle, trayRoll, trayTotal, TRAY_QUEUE, chapterPost, parseChapter, skyChapter, FLOURISH, isFlourish, flourishText, flourishPrompt, FLOURISH_TABLE_LIMIT, FLOURISH_GAP, lootFound, lootRarity, lootDetail, RARITIES, parseAwards, awardsFor, MOODS, moodIcon, moodSummary, moodWord, newWhispers, whisperFor, whisperPrompt, whisperFromAnswer, parseBallot, voteNow, voteScene, voteBallot, voteResultScene, inspirationWinners, inspirationHeld, useInspiration, inspirationSpender, inspireShown, CHANTS, STANDS_NAME_MAX, cleanStandsName, chantText, standsLine, newChants, tavernStake, tavernScene, tavernNow, tavernEntry, tavernShown, tavernSettle, cupHand, judgeClaim, bluffDc, NUMBER_WORDS, rightNow, chapterPlace, latestChapter, lastTime, quietFor, recapLines, NEXT_NOTE_MAX, nextNoteKey, cleanNextNote, heroCardLines, creditsPost, parseCredits, creditsRoll, rollCallNew, heroEntrance, parseLevelUp, levelUpShow, newlyDown, finishingBlows, noteApplied, bossBloodied, momentum, momentumSurge, momentumPercent, momentumPin, momentumHeld, fightPostsAfter, tagTeams, tagTeamFlash, bestTagTeam, ASSAULT_HOLD_MS, withFeatRound, stripFeatRound, earnedFeats, featKeys, newFeats, featShow, featLine, FEAT_ART, nemesisInFight, nemesisEntrance, nemesisGetaway, nemesisFallen, autoRecap, crestFor, storyLeftOff, readMove, moveLabel, laterOption } from "./gamenight.js";
// A practice table is marked by its opening update (no database change), and
// the device that started it also remembers it, in case 30+ updates push the
// opening line out of view.
const PRACTICE_MARK = "PRACTICE TABLE";
import { backend, storage } from "./backend.js";
import { cleanPlan, planEmpty, fightLabel, planBlock, withPlan, seasonalStory, withSeasonalStory } from "./gamenight.js";
import { seatsFor, firstMoves, fightRecap } from "./gamenight.js";
import { BACKDROPS, isInside, backdropLayers, storyPlace } from "./backdrops.js";
import { exploreRolls, rolledSince } from "./explore.js";
import { fightPosts, lastTimeBeats, fightersIn, foeLook, foesLeft, whenUp, whatsLeft, lastMove } from "./comeback.js";
import { isRoundCall, callPick, roundCallPost, roundCallNow, roundCalls, callTally, callAnswer, callShow, oracleAward, callFight } from "./gamenight.js";
import { fightUsed, usedAsk, usedSettle, reactionsDue, reactionWaitText, laterLegendary, laterRound, mapPiecesOf, enemyMove, turnMapPlan, inReach, enemyFlee, coverOn, withCover, strikeFrom, strikesFromAfar, noStrikeLine, withSight, sightEdge, seesFrom, FIGHT_OVER, newFoes } from "./autopilot.js";
import { RULES } from "./rules-version.js";
import { organizeSheet, basics, conditions, sectionMeaning, lookupRule } from "./rules.js";
import { roll, poolExpression, rollableFrom, rollModeFrom, parse as parseDice, critExpression, keepD20, tableRoll, tablePrompt } from "./dice.js";
import { createDie, percentileLabels } from "./dice3d.js";
import { optionFits, meleeAttack, liveAttack, optionReadyAt, optionRunning, splitDamage, sheetWithEdits, tidyMoves, editedAc, tidyParty, COUNTER_DIE, COUNTER_NEEDS, lineOfSight, sheetNames, MAP_PLACES, LIGHTS, cleanLights, litTokens, lightOn, sightFn, sightLabel, sightNotes, templates as enemyTemplates, createEnemies, parseSaves, formatSaves, enemySave, saveBonus, applyHp, status as enemyStatus, standing, rollInitiative, publicEnemies, combatOrder, nextTurn, upNext, isSittingOut, sittingOut, maxHpFromSheet, changePartyHp, partyHpStatus, combatStats, acRange, concentrationDc, attackOutcome, hitReportText, hitHandledText, parseHitReport, attackAskText, parseAttackAsk, attackVerdictText, parseTypedToHit, hitMark, chronicleLine, attacksFromNotes, riderText, deathSave, buildAttack, abilityMods, attackBreakdown, slotKey, resourceLeft, spendResource, rest as restResources, hitDice, HIT_DICE, castableLevels, upcastAttack, spentAbilities, pickEncounter, mergeEncounter, answersRollAsk, scenePassages, boardMoment, SKILLS, ABILITY_FULL, rollAskText, parseRollAsk, rollAskLabel, riderSaveAnswer, rageResists, rollAskVerdict, rollAskBonus, rollAskResults, enemyTier, TIERS, enemyRoutine, swingCount, sceneAudience, addressScene, sceneFor, sceneIsFor, tidyModelText, sceneMood, sessionStats, ZONES, zoneOf, withZone, OPPORTUNITY, opportunityFrom, handout, readInventory, setGold, addItem, coinAmount, inventoryRequest, wagerRepeat, applyInventory, aiDmReady, AI_DM_PACES, AI_DM_DIFFICULTIES, enemyTargetIndex, fightBeats, fightNarrationDue, speechChunks, statusChanges, actionPop, rankVoices, cleanJournal, mergeJournal, journalLines, cleanNemesis, nemesisTauntReady, nemesisTauntScene, NEMESIS_MARK, effectRounds, effectLine, fightTag, activeEffects, effectStoryLine, costEstimate, dollars, isSaveSpell, legendaryLeft, legendaryStamp, shieldUp, readNumbers, withNumbersLine, sheetWithNumbers, PREVIOUSLY, previouslyOn, previouslyParts, lairAction, phaseDue, phaseLine, rechargeOf, planTurn, hitReaction, reactionAskText, reactionAskFrom, reactionUsedText, reactionDeclinedText, reactionAnswer, roleLevel, levelupSheet, levelupPrompt, MAP_COLS, MAP_ROWS, mapFeet, cleanMap, tokenAt, visibleSquares, zoneFromMap, mapSetup, cleanTerrain, cleanLayout, layoutEmpty, layoutTerrain, layoutMoves, reachable, AREAS, areaSquares, storyConditions, enemyAttackMode, damageAtZero, saveDamage, encounterDifficulty, spotlightLine, DEFAULT_CORRECTIONS, parseCorrections, formatCorrections, correctTranscript, enemyTurnTaken, enemyTurnCheck, fightTurnNow, fixTurnCall, fightTurnLine, freshFight, sideQuestLine, mapLines, cleanClocks, clockFull, clockLabel, mergeClocks, CLOCKS_MAX, CLOCK_SIZES, cleanFactions, mergeFactions, factionLabel, standingWord, unlockedFavors, favorPost, favorUsed, favorLines, sessionFavors, tierWord, FACTIONS_MAX, STANDING_MIN, STANDING_MAX, FAVOR_TIERS, cleanPlaces, mergePlaces, suggestPlaces, placeLayout, placeIcon, placeWord, PLACES_MAX, PLACE_KINDS, cleanStronghold, strongholdRooms, buildRoom, addToChest, strongholdGift, strongholdLabel, strongholdIcon, strongholdPost, strongholdUsed, strongholdUseLines, STRONGHOLD_KINDS, isTwistPost, twistPost, twistUsed, twistLines, sessionTwists, TWIST_CHARS, cleanHall, inductHall, hallLines, hazardAt, hazardIcon, coverWord, enemyOut, hallBadgeKeys, hallBadgeById, cleanSky, skyLabel, SKY_TIMES, SKY_WEATHER, campScene, parseCampScene, campBreakScene, campNow, campLines, campPost, campShown, campExtra, campGold, campGoods, campPrice, campRumors, campDeed, rumorGrade, RUMOR_WORDS, trainedSkills, trainingUse, trainingSpender, CAMP_ASKS, CAMP_BUY_MAX, CAMP_EVENINGS, CAMP_BREAK, fightHeld, pauseScene, pauseShown, resumeScene, FIGHT_PAUSED, FIGHT_RESUMED, cleanPicture } from "./encounter.js";
import { party as starterParty, recap as starterRecap, sheets, heroes, NEW_GAME_MARK, newGameOpening, freeName, arrivalSteer } from "./campaign.js";
// Everyone can attack from hiding: advantage for that one attack (and while
// Invisible it's on by itself).
const HIDDEN_OPTION = { name: "Hidden or unseen", mode: "advantage", lasts: "attack", hidden: true,
  note: "Attacking from hiding, unseen, or Invisible: advantage. The attack gives your position away." };
// Sheets as the DM typed them ("Combat | Counter -- …") read the same way
// everywhere: names, rules, suggestions, loot and the Attack card.
const readRoom = backend.room;
backend.room = async code => { const room = await readRoom(code); return room?.party ? { ...room, party: tidyParty(room.party) } : room; };
for (const sheet of Object.values(sheets)) {
  if (sheet?.attacks?.length && !(sheet.attackOptions ?? []).some(option => option.hidden)) sheet.attackOptions = [...(sheet.attackOptions ?? []), HIDDEN_OPTION];
}

const $ = id => document.getElementById(id);
// Longest player action (migration 0016: was 300).
const ACTION_MAX = 1000;
// Replaces a container's contents only when the new markup differs from what
// was last drawn there. The 1.5-second poll redraws often; skipping identical
// redraws keeps taps from landing on a button that was just swapped out, and
// keeps what the DM is reading (an enemy's last roll) and typing in place.
function renderInto(container, nodes) {
  const html = nodes.map(node => node.outerHTML ?? node.textContent).join("");
  if (container.renderedHtml === html && container.childNodes.length) return false;
  container.renderedHtml = html;
  container.replaceChildren(...nodes);
  return true;
}
const setText = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
const room = new URLSearchParams(location.search).get("room");
let isHost = false;
let state;
let editId;
let syncing = false;
let listening = false;
let recognition;
let restartTimer;
let publishTimer;
let publishDeadline;
let writing = false;
let pendingSpeech = "";
let lastFinal = 0;
let ended = false;
// A phone at its very first table (nothing it has ever picked or opened is
// stored yet): the Scene tab walks it through picking a character.
const FIRST_STEPS = "dnd-first-steps";
const firstSteps = { active: storage.get(FIRST_STEPS) === null && storage.get("dnd-character") === null && storage.get("dnd-tab") === null, picked: false };

function list(id, values) {
  $(id).replaceChildren(...values.map(value => {
    const item = document.createElement("li");
    item.textContent = value;
    return item;
  }));
}

function selectedCharacter() {
  return state?.party[Number($("character").value)];
}

// ── Suggestions → the Attack card. A suggestion that names something on the
// card (Reckless Attack, Hunter's Mark, Trip Attack, Greataxe) gets a button
// that opens the Attack card with that attack picked and that option ticked,
// so "use Reckless" isn't a hunt for the right checkbox. ──
// Curly and straight apostrophes match: the roster says Hunter’s Mark, the
// Attack card Hunter's Mark.
const matchable = text => String(text).toLowerCase().replace(/[‘’ʼ]/g, "'");
const baseName = name => matchable(name.replace(/\s*\(.*\)\s*$/, "").replace(/\s+(shot|attack)$/i, "").trim());
function cardLink(text, index) {
  const sheet = sheets[partyName(index)];
  if (!sheet || isHost) return null;
  // Only what the suggestion is about (its name, before "—"), never its
  // description: "no Rage damage, Reckless" must not link Reckless.
  const titled = String(text).match(/^(?:From your sheet, if available|Also on your sheet):\s*(.+?)\s+—/);
  const words = matchable(titled ? titled[1] : String(text));
  let option = null;
  let choice = null;
  for (const entry of sheet.attackOptions ?? []) {
    if (entry.rage || entry.hidden) continue; // Raging follows the rage itself
    const picked = (entry.choices ?? []).find(([name]) => words.includes(matchable(name)));
    if (picked) { option = entry; choice = picked[0]; break; }
    const base = baseName(entry.name);
    if (!option && base.length > 3 && new RegExp("\\b" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(words)) option = entry;
  }
  const attacks = attacksFor(index);
  // "Razor Shuriken (Q)" is named "Razor Shuriken" in a suggestion.
  let attackIndex = attacks.findIndex(attack => words.includes(matchable(attack.name)) || (baseName(attack.name).length > 3 && words.includes(baseName(attack.name))));
  // A feature on the "This turn" strip (Living Shadow, Action Surge, Rage).
  const features = (sheet.resources ?? []).flatMap(resource => [resource.name, ...(resource.covers ?? []).map(entry => Array.isArray(entry) ? entry[0] : entry)]);
  const feature = features.find(name => name.length > 3 && words.includes(matchable(name))) ?? null;
  if (!option && attackIndex < 0 && !feature) return null;
  const label = [feature ?? "", attackIndex >= 0 ? attacks[attackIndex].name : "", option ? (choice ?? option.name.replace(/\s*\(.*\)\s*$/, "")) : ""].filter(Boolean).join(" + ");
  return { option, choice, attackIndex, feature, label };
}
function cardLinkButton(link, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "quiet card-link";
  button.textContent = "⚔️ Set up on the Attack card: " + link.label;
  button.onclick = () => useOnCard(link, index);
  return button;
}
function useOnCard(link, index) {
  if (Number($("character").value) !== index || !state?.combat) return;
  showTab("combat");
  // Which attack, decided now: a melee-only option (Reckless) needs a melee
  // weapon picked, whatever was selected when the suggestion was drawn.
  const attacks = attacksFor(index);
  let attackIndex = link.attackIndex;
  if (attackIndex < 0 && link.option?.melee && (attacks[attackFlow.index]?.ranged || attacks[attackFlow.index]?.save)) {
    attackIndex = attacks.findIndex(attack => !attack.ranged && !attack.save);
  }
  if (attackIndex >= 0 && attackIndex !== attackFlow.index) $("attack-list").children[attackIndex]?.click();
  if (link.option) {
    // Tick the card's own checkbox, so whatever it does (spend a slot for
    // Hunter's Mark, start concentrating) happens the usual way.
    const box = $("attack-options").querySelector('label[data-option="' + CSS.escape(link.option.name) + '"] input');
    if (box && !box.checked && !box.disabled) box.click();
    if (link.choice) {
      const pick = $("attack-options").parentElement.querySelector('select[data-option="' + CSS.escape(link.option.name) + '"]');
      queueMicrotask(() => {
        const live = $("attack-options").parentElement.querySelector('select[data-option="' + CSS.escape(link.option.name) + '"]') ?? pick;
        if (live && [...live.options].some(entry => entry.value === link.choice)) { live.value = link.choice; live.dispatchEvent(new Event("change")); }
      });
    }
  }
  // A strip feature isn't spent for them: point at its button instead.
  if (link.feature) {
    const button = [...$("turn-features").querySelectorAll("button, .turn-feature")].find(item => matchable(item.textContent).includes(matchable(link.feature)));
    button?.classList.add("is-suggested");
    setTimeout(() => button?.classList.remove("is-suggested"), 6000);
  }
  scrollToCard($("attack-card"));
}

// Scroll a card so its top sits just under the pinned header and character
// bar (scrollIntoView's "start" tucks it underneath them).
// With a duration (ms), it glides there at that pace instead of the browser's
// quick smooth scroll, so a player can follow where they're being taken.
function scrollToCard(element, duration = 0) {
  if (!element) return;
  placeMoves++;
  requestAnimationFrame(() => {
    const covered = [document.querySelector(".hdr"), $("char-bar")]
      .filter(bar => bar && !bar.hidden && bar.offsetParent !== null)
      .reduce((sum, bar) => sum + bar.getBoundingClientRect().height, 0);
    const top = Math.max(0, element.getBoundingClientRect().top + window.scrollY - covered - 8);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!duration || still) { window.scrollTo({ top, behavior: still ? "auto" : "smooth" }); return; }
    const from = window.scrollY;
    const start = performance.now();
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const step = now => {
      const t = Math.min(1, (now - start) / duration);
      window.scrollTo(0, from + (top - from) * ease(t));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
const TURN_CARD_GLIDE = 1400; // ms: the slow ride back up to End my turn

function showOptions() {
  const character = selectedCharacter();
  if (!character) return;
  storage.set("dnd-character", $("character").value);
  $("character-role").textContent = character.role;
  drawConditions();
  drawConcentration(); // a save waiting for this character shows up now
  if (state) drawRollAsks(); // and a roll the DM asked of them
  const rolls = sheets[character.name]?.rolls ?? [];
  $("quick-rolls").hidden = !rolls.length;
  $("quick-roll-chips").replaceChildren(...rollTiles(rolls));
  $("combat-rolls").replaceChildren(...rollTiles(rolls));
  $("combat-rolls-card").hidden = !rolls.length || isHost;
  drawCombatSkills();
  drawSheetSkills();
  drawExplore();
  drawBless();
  drawCombat();
  updateChips();
  $("action-label").textContent = "What is " + character.name + " doing?";
  // On a shared phone, say whose post this is right on the button.
  $("action-submit").textContent = "Post as " + character.name.replace(/^The /, "");
  // A split party: only the updates this character heard (the DM sees all).
  const recent = isHost ? state.scenes : state.scenes.filter(scene => sceneIsFor(scene, character.name));
  const advice = recommend(withoutSpent(character, spentFor(Number($("character").value))), recent);
  const latest = recent.at(-1);
  $("situation").textContent = advice.situation + (latest ? " · Updated " +
    new Date(latest.created).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }) : "");
  const line = latest ? sceneText(latest) : "";
  $("responding-to").textContent = line ? "Responding to: “" + (line.length > 140 ? line.slice(0, 140) + "…" : line) + "”" : "";
  showAdvice(advice, character);
}

function rollTiles(rolls) {
  return rolls.map(([label, value]) => {
    const expression = rollableFrom(value);
    const tile = document.createElement(expression ? "button" : "div");
    tile.className = "stat" + (value.endsWith("*") ? " is-unconfirmed" : "") + (expression ? " is-rollable" : "");
    if (expression) {
      tile.type = "button";
      tile.setAttribute("aria-label", "Roll " + label + " (" + expression + ")");
      tile.onclick = () => openDice(expression, label, null, rollModeFrom(value));
    }
    const number = document.createElement("strong");
    number.textContent = value.replace(/\*$/, "");
    const name = document.createElement("span");
    name.textContent = label;
    tile.append(number, name);
    return tile;
  });
}

function showAdvice(advice, character) {
  const index = Number($("character").value);
  $("options").replaceChildren(...advice.options.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    // Only a suggestion named after something on the sheet ("From your
    // sheet: Hunter's Mark — …") gets a card link; general advice doesn't.
    const link = /^(?:From your sheet, if available|Also on your sheet):/.test(text) ? cardLink(text, index) : null;
    if (link) item.append(cardLinkButton(link, index));
    return item;
  }));
  $("ask-dm").textContent = advice.question;
  drawSheet(character);
  resetClaude();
}

let claudeFor = "";
function resetClaude() {
  const key = $("character").value + ":" + (state?.scenes.at(-1)?.id ?? "");
  $("claude").hidden = !state?.ai || ended;
  $("claude-off").hidden = !$("claude").hidden;
  if (key === claudeFor) return;
  const sameCharacter = claudeFor !== "" && claudeFor.split(":")[0] === $("character").value;
  claudeFor = "";
  // A new update doesn't snatch an answer the player is reading (the page
  // would jump): it stays, marked as written before the latest update.
  if (sameCharacter && !$("claude-answer").hidden) {
    $("claude-status").textContent = "This answer was written before the latest update. Ask again for fresh ideas.";
    claudeFor = $("character").value + ":earlier";
    return;
  }
  $("claude-answer").hidden = true;
  $("claude-status").textContent = "";
}

let claudeAsking = false;
async function askClaude(question = "") {
  const index = $("character").value;
  const sceneId = state?.scenes.at(-1)?.id;
  // Every way to ask is off until the answer is in, so one tap is one Claude call.
  const buttons = [$("ask-claude"), $("question-form").querySelector("button"), $("ask-know")];
  for (const button of buttons) button.disabled = true;
  claudeAsking = true;
  $("claude-status").textContent = (question ? "Claude is thinking about your question" : "Claude is reading the whole story")
    + " (about a minute). Keep playing: the answer shows up here.";
  try {
    const advice = await backend.advise(room, Number(index), question, spentFor(Number(index)), tableContext(Number(index)));
    // The answer cost a Claude call: show it even if the scene moved on or
    // someone switched characters while it was being written, and say so.
    const switched = $("character").value !== index;
    const movedOn = !question && state.scenes.at(-1)?.id !== sceneId;
    claudeFor = $("character").value + ":" + (state.scenes.at(-1)?.id ?? ""); // stays until the next update
    $("claude-reply").hidden = !advice.answer;
    $("claude-asked").textContent = question ? "You asked: “" + question + "”" : "";
    $("claude-reply").querySelector("span").textContent = advice.answer ?? "";
    $("claude-situation").textContent = "Claude · " + advice.situation;
    $("claude-big-picture").hidden = !advice.bigPicture;
    $("claude-big-picture").querySelector("span").textContent = advice.bigPicture ?? "";
    $("claude-options").replaceChildren(...advice.options.map(option => claudeOption(option, Number(index))));
    $("claude-ask").textContent = advice.question;
    $("claude-answer").hidden = false;
    $("claude-status").textContent = switched ? "This answer is for " + state.party[Number(index)]?.name + "."
      : movedOn ? "Written for the update before the latest one; ask again for a fresh read." : "";
    if (question) $("question-text").value = "";
    if (currentTab === "moves") scrollToCard($("claude-answer"));
  } catch (error) {
    $("claude-status").textContent = error.message || "Claude could not answer. Try again.";
  } finally {
    for (const button of buttons) button.disabled = false;
    claudeAsking = false;
  }
}

// One Claude option: what to do, why, how it works, and an editable line to
// post straight into the story.
// After "Add to story": on your own turn in a fight, the next step is the
// Combat tab (with the suggestion set up on the Attack card when it names
// something there); otherwise the Scene, at your post, where the DM answers.
function goAfterDeclare(option, characterIndex) {
  if (Number($("character").value) !== characterIndex) return;
  const combat = state?.combat;
  if (combat && combat.turn === "pc:" + characterIndex) {
    const link = cardLink(option.action ?? "", characterIndex);
    if (link) useOnCard(link, characterIndex);
    else { showTab("combat"); scrollToCard($("combat-head"), TURN_CARD_GLIDE); }
    return;
  }
  if (combat) {
    showTab("combat");
    scrollToCard($("fight-log"));
    $("notice").textContent = "Added to the story. The DM's reply shows up here.";
    return;
  }
  showTab("scene");
  const newest = $("since-actions").firstElementChild;
  (newest && !$("since-wrap").hidden ? newest : $("since-wrap")).scrollIntoView({ behavior: "smooth", block: "center" });
  $("notice").textContent = "Added to the story. The DM's reply shows up here.";
}
function claudeOption(option, characterIndex) {
  const item = document.createElement("li");
  const action = document.createElement("span");
  action.textContent = option.action;
  const why = document.createElement("small");
  why.textContent = option.why;
  item.append(action, why);
  if (option.explain) {
    const explain = document.createElement("p");
    explain.className = "how-it-works";
    const label = document.createElement("strong");
    label.textContent = "How it works: ";
    explain.append(label, option.explain);
    item.append(explain);
  }
  const link = cardLink(option.action ?? "", characterIndex); // the action itself, not its explanation
  if (link) item.append(cardLinkButton(link, characterIndex));
  if (option.declare && backend.postAction && Array.isArray(state?.actions)) {
    const form = document.createElement("form");
    form.className = "declare";
    const field = document.createElement("textarea");
    field.rows = 2;
    field.maxLength = ACTION_MAX;
    field.value = option.declare;
    field.setAttribute("aria-label", "Edit this action before adding it to the story");
    const button = document.createElement("button");
    button.type = "submit";
    button.className = "secondary";
    button.textContent = "Add to story";
    form.append(field, button);
    form.onsubmit = async event => {
      event.preventDefault();
      const text = field.value.trim();
      if (!text) return;
      button.disabled = true;
      try {
        await backend.postAction(room, characterIndex, text);
        button.textContent = "Added ✓";
        await sync();
        goAfterDeclare(option, characterIndex);
      } catch (error) {
        button.disabled = false;
        $("claude-status").textContent = error.message;
      }
    };
    item.append(form);
  }
  return item;
}

$("question-form").onsubmit = event => {
  event.preventDefault();
  const question = $("question-text").value.trim();
  if (question && !claudeAsking) askClaude(question);
};

// ── Character sheet: stats, then Attacks / Spells by level / Features /
// Skills / Table moves, each entry tappable for the built-in rule. No AI call.
function sheetEntry(entry) {
  const item = document.createElement("details");
  item.className = "sheet-entry";
  const summary = document.createElement("summary");
  const name = document.createElement("span");
  name.className = "entry-name";
  name.textContent = entry.name;
  summary.append(name);
  if (entry.rule?.meta) {
    const meta = document.createElement("small");
    meta.textContent = entry.rule.meta;
    summary.append(meta);
  }
  item.append(summary);
  const rule = document.createElement("p");
  rule.textContent = entry.rule?.text ?? "A move specific to your table. Its details are in the note below; ask the DM about limits.";
  item.append(rule);
  for (const note of entry.notes) {
    const tableNote = document.createElement("p");
    tableNote.className = "table-note";
    const label = document.createElement("strong");
    label.textContent = "At your table: ";
    tableNote.append(label, note);
    item.append(tableNote);
  }
  return item;
}

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const signed = value => (value >= 0 ? "+" : "") + value;

// The full sheet (ability scores, combat stats, saves, skills, spellcasting,
// items, routine, open questions) for characters that have one in campaign.js.
function drawFullSheet(character) {
  const full = sheets[character.name];
  $("sheet-full").hidden = !full;
  if (!full) return $("sheet-full").replaceChildren();
  const parts = [element("p", "fineprint", full.note)];

  const scores = element("div", "ability-grid");
  for (const [label, score, modifier] of full.abilities) {
    const box = element("div", "ability");
    box.append(element("span", "ability-label", label), element("strong", "", signed(modifier)), element("span", "ability-score", String(score)));
    scores.append(box);
  }
  parts.push(scores);

  const pairList = (title, pairs) => {
    const list = element("dl", "sheet-pairs");
    for (const [label, value] of pairs) {
      const dd = element("dd", "", value);
      const meaning = sectionMeaning(label);
      if (meaning) dd.append(element("small", "pair-meaning", meaning));
      list.append(element("dt", "", label), dd);
    }
    const wrap = element("section", "sheet-section");
    wrap.append(element("h3", "", title), list);
    return wrap;
  };
  parts.push(pairList("Combat", full.combat));

  const saves = element("section", "sheet-section");
  const saveChips = element("div", "chips saves");
  for (const [label, value, status] of full.saves) {
    const chip = element("span", status ? "is-proficient" : "", label + " " + value + (status ? " ●" : ""));
    if (status) chip.title = status;
    saveChips.append(chip);
  }
  saves.append(element("h3", "", "Saving throws (● proficient)"), saveChips);
  parts.push(saves);

  const skills = element("details", "sheet-section sheet-skills");
  skills.append(element("summary", "", "Skills (all 18)"));
  const table = element("ul", "skill-list");
  for (const [name, ability, value, status] of full.skills) {
    const row = element("li", status === "proficient" ? "is-proficient" : "");
    row.append(element("span", "", name + " "), element("small", "", ability), element("strong", "", value));
    if (status) row.append(element("em", "", status));
    // Tap a skill to roll it (and share it): "roll Deception" is one tap.
    if (rollableFrom(value)) {
      row.classList.add("is-rollable");
      row.setAttribute("role", "button");
      row.tabIndex = 0;
      row.title = "Roll " + name;
      row.onclick = () => rollSkill(name, value);
      row.onkeydown = event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); rollSkill(name, value); } };
    }
    table.append(row);
  }
  skills.append(table);
  parts.push(skills);

  if (full.spellcasting) parts.push(pairList("Spellcasting", full.spellcasting));
  if (full.items?.length) {
    const items = element("section", "sheet-section");
    items.append(element("h3", "", "Magic items"));
    for (const [name, text] of full.items) {
      const item = element("p", "sheet-item");
      item.append(element("strong", "", name), element("span", "", text));
      items.append(item);
    }
    parts.push(items);
  }
  for (const [title, lines] of [...(full.lists ?? []), ["First-turn attack routine", full.routine], ["Table defaults (the DM can change these)", full.defaults], ["Identity", full.identity?.map(([label, value]) => label + ": " + value)]]) {
    if (!lines?.length) continue;
    const box = element("details", "sheet-section");
    box.append(element("summary", "", title));
    const list = element(title.startsWith("Open") ? "ol" : "ul", "sheet-lines");
    for (const line of lines) list.append(element("li", "", line));
    box.append(list);
    parts.push(box);
  }
  $("sheet-full").replaceChildren(...parts);
}

function drawSheet(character) {
  drawFullSheet(character);
  const sheet = organizeSheet(character);
  $("sheet-stats").replaceChildren(...sheet.stats.map(stat => {
    const chip = document.createElement("span");
    chip.textContent = stat;
    return chip;
  }));
  $("sheet-sections").replaceChildren(...sheet.sections.map(section => {
    const wrap = document.createElement("section");
    wrap.className = "sheet-section";
    const title = document.createElement("h3");
    title.textContent = section.title;
    wrap.append(title);
    const meaning = sectionMeaning(section.title);
    if (meaning) wrap.append(Object.assign(document.createElement("p"), { className: "section-meaning", textContent: meaning }));
    wrap.append(...section.entries.map(sheetEntry));
    return wrap;
  }));
  $("sheet-confirm").hidden = !sheet.confirm.length;
  $("sheet-confirm-list").replaceChildren(...sheet.confirm.map(sheetEntry));
  $("character-empty").hidden = sheet.sections.length > 0 || sheet.confirm.length > 0;
}

$("basics-list").replaceChildren(...basics.flatMap(([term, text]) => {
  const dt = document.createElement("dt");
  dt.textContent = term;
  const dd = document.createElement("dd");
  dd.textContent = text;
  return [dt, dd];
}));

// ── Character chips (the select stays as the source of truth) ──
function updateChips() {
  for (const chip of $("char-chips").children) {
    const active = chip.dataset.index === $("character").value;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  }
  drawHeroBar();
}
// 🛡️ A player's phone shows one hero at the top on every tab: crest, name, a
// live HP bar and AC. Tap it for the sheet; Switch opens the row of names (and
// the way to the stands). A new player, and the DM, see the names themselves.
let heroHp = { name: null, hp: null };
function drawHeroBar() {
  const index = Number($("character").value);
  const member = $("character").value === "" ? null : state?.party?.[index];
  const show = Boolean(member) && !isHost && !boardMode && !(firstSteps.active && !firstSteps.picked);
  $("hero-bar").hidden = !show;
  $("char-bar").classList.toggle("is-hero", show);
  if (!show) return;
  const crest = "art/crests/" + crestFor(member) + ".svg";
  if ($("hero-crest").getAttribute("src") !== crest) $("hero-crest").src = crest;
  setText("hero-name", member.name.replace(/^The /, ""));
  const record = hpAvailable() ? hpRecord(index) : null;
  const health = partyHpStatus(record);
  const ac = partyAc(index);
  const hp = record ? (health === "down" ? "DOWN" : record.hp + " / " + record.max + " HP" + (record.temp ? " +" + record.temp : "")) : hpAvailable() ? "Tap to set your HP" : "";
  setText("hero-line", [hp, ac ? "AC " + ac.text : ""].filter(Boolean).join(" · "));
  $("hero-me").className = "hero-me is-" + health;
  $("hero-me").setAttribute("aria-label", member.name.replace(/^The /, "") + ($("hero-line").textContent ? ", " + $("hero-line").textContent : "") + ". Open your sheet");
  $("hero-hp-fill").style.width = (record?.max ? Math.max(0, Math.min(100, record.hp / record.max * 100)) : 0) + "%";
  // Hurt or healed: the bar shows it for a moment.
  if (heroHp.name === member.name && record && heroHp.hp !== null && heroHp.hp !== record.hp) {
    const change = record.hp < heroHp.hp ? "is-hurt" : "is-healed";
    $("hero-bar").classList.remove("is-hurt", "is-healed");
    void $("hero-bar").offsetWidth;
    $("hero-bar").classList.add(change);
  }
  heroHp = { name: member.name, hp: record?.hp ?? null };
}
function openHeroSwitch(open) {
  $("char-bar").classList.toggle("is-open", open);
  $("hero-switch").setAttribute("aria-expanded", String(open));
  $("hero-switch").textContent = open ? "Close" : "Switch";
}
$("hero-switch").onclick = () => openHeroSwitch(!$("char-bar").classList.contains("is-open"));
$("hero-me").onclick = () => {
  showTab("sheet");
  scrollToCard($("hp-sheet"));
};
function drawChips() {
  $("char-chips").replaceChildren(...state.party.map(({ name }, index) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.dataset.index = String(index);
    chip.textContent = name.replace(/^The /, "");
    chip.onclick = () => {
      firstSteps.picked = true;
      openHeroSwitch(false);
      $("character").value = String(index);
      $("character").dispatchEvent(new Event("change"));
    };
    return chip;
  }));
  updateChips();
  drawFirstSteps();
}

// ── First steps: a new player's first table. Pick who you play (a character
// another phone is on says so, but isn't locked), see that character's first
// moves, and how a turn and a roll work. Every seat taken: the DM adds a new
// character in one tap (DM tab → AI DM → Add a character mid-game). No
// Claude call, and this phone claims no seat until it picks.
function drawFirstSteps() {
  const show = firstSteps.active && !isHost && !boardMode && !ended && Boolean(state?.party?.length);
  $("first-steps").hidden = !show;
  if (!show) return;
  const seats = seatsFor(state.party, state.here);
  const mine = firstSteps.picked ? Number($("character").value) : -1;
  const open = seats.filter(seat => !seat.taken);
  $("first-step-pick-note").textContent = firstSteps.picked ? "You're " + partyName(mine).replace(/^The /, "") + ". Tap another to switch."
    : open.length ? "Your DM may have one in mind for you." : "Every character has a player. Ask the DM to add you: it's one tap in their DM tab, under Add a character mid-game.";
  // Redrawn only when a seat changes, so a focused button keeps its focus
  // through the table's refreshes (Codex review).
  const key = JSON.stringify([mine, seats]);
  if ($("first-steps-seats").dataset.key !== key) {
    $("first-steps-seats").dataset.key = key;
    $("first-steps-seats").replaceChildren(...seats.map(seat => {
      const pick = element("button", "first-seat" + (seat.index === mine ? " is-mine" : ""), "");
      pick.type = "button";
      pick.setAttribute("aria-pressed", String(seat.index === mine));
      pick.append(element("strong", "", seat.name.replace(/^The /, "")), element("span", "", seat.role + (seat.taken && seat.index !== mine ? " · someone's playing" : "")));
      pick.onclick = () => {
        firstSteps.picked = true;
        $("character").value = String(seat.index);
        $("character").dispatchEvent(new Event("change"));
      };
      return pick;
    }));
  }
  const character = firstSteps.picked ? selectedCharacter() : null;
  const moves = character ? firstMoves(characterAbilities(character).ready) : [];
  $("first-step-pick").classList.toggle("is-now", !character);
  $("first-step-moves").classList.toggle("is-now", Boolean(character));
  $("first-step-play").classList.toggle("is-now", Boolean(character));
  $("first-step-moves-note").textContent = !character ? "Pick a character first."
    : moves.length ? character.name.replace(/^The /, "") + " can use " + moves.join(", ") + ". The Moves tab suggests one for the scene."
    : "The Moves tab lists what " + character.name.replace(/^The /, "") + " can do and suggests one for the scene.";
  $("first-steps-moves").hidden = !character;
  $("first-steps-done").hidden = !character;
}
function endFirstSteps() {
  firstSteps.active = false;
  storage.set(FIRST_STEPS, "done");
  $("first-steps").hidden = true;
  sayHere();
}
$("first-steps-skip").onclick = () => { firstSteps.picked = true; endFirstSteps(); };
$("first-steps-done").onclick = endFirstSteps;
$("first-steps-moves").onclick = () => showTab("moves");

// ── Tabs ──
const TAB_KEY = "dnd-tab";
let currentTab = "scene";
// The DM tab's jump row: its lit chip and when the DM last touched it.
let dmHereFrame = 0, dmHereChip = null, dmRowTouched = 0;
const DM_ROW_HANDS_OFF = 2500; // ms after the DM's last touch on the row
// The roll the DM asks for, the story box and Bless follow the player to
// whichever of the two tabs is open, so a fight never needs the Scene tab.
function seatCards(name) {
  if (name !== "scene" && name !== "combat") return;
  for (const seat of document.querySelectorAll('[data-seat^="' + name + ':"]')) {
    const card = $(seat.dataset.seat.split(":")[1]);
    if (card.parentElement !== seat) seat.append(card);
  }
}
function showTab(name) {
  if (name === "claude") name = "moves"; // Claude now lives on the Moves tab
  if (!$("tab-" + name) || $("tab-" + name).hidden) name = "scene";
  if (state && (name === "sheet" || name === "combat")) queueMicrotask(drawHp);
  if (name === "dm") queueMicrotask(drawPlanner); // the journal's NPCs may have changed
  currentTab = name;
  seatCards(name);
  for (const panel of document.querySelectorAll(".tab-panel")) panel.hidden = panel.dataset.panel !== name;
  for (const button of document.querySelectorAll(".tab-btn")) {
    const active = button.dataset.tab === name;
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
  }
  if (name === "scene") $("tab-scene").classList.remove("has-news");
  else if (state) drawAiDmRolls(); // rolls still owed: the Scene tab keeps its dot
  $("char-bar").hidden = name === "dm";
  if (name === "dm") drawDmJump();
  if (name === "sheet") queueMicrotask(drawSheetJump); // once the cards have drawn
  storage.set(TAB_KEY, name);
  placeMoves++;
  window.scrollTo({ top: 0 });
}
for (const button of document.querySelectorAll(".tab-btn")) button.onclick = () => showTab(button.dataset.tab);

function drawRoster(playing = null) {
  const kept = playing ? state.party.findIndex(member => member.name === playing) : -1;
  const stored = kept >= 0 ? String(kept) : $("character").value || storage.get("dnd-character");
  $("character").replaceChildren(...state.party.map(({name}, index) => new Option(name, index)));
  if (state.party[Number(stored)]) $("character").value = stored ?? "0";
  if (playing && kept < 0) $("notice").textContent = playing + " left the game. Tap the character you're playing now.";
  drawChips();
  drawPartyActions();
  if (!isHost) return;
  $("roster").replaceChildren(...state.party.map(({name, role, moves}, index) => {
    const box = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = name;
    box.append(legend);
    for (const [key, value, label, limit] of [
      ["name", name, "Name", 70],
      ["role", role, "Class and subclass", 90],
      ["moves", moves, "Available abilities", 5000]
    ]) {
      const wrapper = document.createElement("label");
      const field = document.createElement(key === "moves" ? "textarea" : "input");
      wrapper.append(label, field);
      field.name = key + index;
      field.maxLength = limit;
      field.value = value;
      field.required = key === "name";
      box.append(wrapper);
    }
    // A new game (or a practice table) can drop a character; the campaign's
    // tables keep theirs, since their sheets carry to the next session.
    if (isPractice() && state.party.length > 1) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "danger-soft roster-remove";
      remove.textContent = "Remove " + name + " from this game";
      remove.onclick = () => removeCharacter(index, remove);
      box.append(remove);
    }
    return box;
  }));
  // A table started before a character joined the campaign (JPeso) can add
  // them from the roster, up to eight; a new game can add the ready-made
  // heroes too.
  const missing = joinable();
  if (missing.length && state.party.length < 8) {
    const row = document.createElement("div");
    row.className = "action-row roster-add";
    for (const member of missing) {
      const add = document.createElement("button");
      add.type = "button";
      add.className = "ghost";
      add.textContent = "Add " + member.name + " to this table";
      add.onclick = async () => {
        add.disabled = true;
        try {
          await backend.saveParty(room, [...state.party.map(({ name, role, moves }) => ({ name, role, moves })), { name: member.name, role: member.role, moves: member.moves }]);
          $("notice").textContent = member.name + " joined the table.";
          await sync();
          welcomeNewcomer({ name: member.name, role: member.role });
        } catch (error) {
          add.disabled = false;
          $("notice").textContent = /five characters/i.test(error.message) ? "Adding a sixth character needs the latest database update (migration 0019)." : error.message;
        }
      };
      row.append(add);
    }
    $("roster").append(row);
  }
}

// Takes one character out of the table. Not during a fight: the initiative
// order goes by seat. HP, spell slots and items stay with the name, so adding
// them back later brings it all back.
async function removeCharacter(index, button) {
  const member = state.party[index];
  if (!member || state.party.length < 2) return;
  if (state.combat) {
    $("notice").textContent = "End the fight first: the combat order goes by seat.";
    return;
  }
  if (!window.confirm("Remove " + member.name + " from this game? Whoever plays them picks another character. Adding them back later brings back their HP and spell slots.")) return;
  button.disabled = true;
  try {
    await backend.saveParty(room, state.party.filter((_, at) => at !== index).map(({ name, role, moves }) => ({ name, role, moves })));
    $("notice").textContent = member.name + " left the game.";
    await sync();
  } catch (error) {
    button.disabled = false;
    $("notice").textContent = error.message;
  }
}

// Back at the table: a reload, the connection back after RECONNECTING, or the
// phone back from another app or a dark screen after a minute or more. The
// first fresh snapshot then says where things stand (rightNow): whose turn it
// is and what the table is waiting on. Words only: no chime, no dice tray, no
// roll asked again. On the "While you were away" card when it's up and on
// screen (the Scene tab), else a pop-up that stays long enough to read.
const REJOIN_AWAY = 60000;
let rejoining = true;
let hiddenSince = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenSince = Date.now(); return; }
  if (hiddenSince && Date.now() - hiddenSince >= REJOIN_AWAY) rejoining = true;
  hiddenSince = 0;
});
function tableRightNow() {
  if (!state || ended) return "";
  const combat = state.combat;
  const order = liveOrder();
  const current = combat ? order.find(entry => entry.key === combat.turn) : null;
  const me = myIndex();
  const owed = (state.party ?? []).flatMap((_, index) => pendingRollAsks(index).filter(({ ask }) => ask.kind !== "attack")
    .map(({ ask }) => ({ who: partyName(index) ?? "", label: rollAskLabel(ask) })));
  return rightNow({
    fight: Boolean(combat), round: combat?.round, turn: current ? { name: current.name, kind: current.kind } : null,
    unrolled: current ? [] : order.filter(entry => entry.kind === "pc" && entry.initiative === null).map(entry => entry.name),
    owed, me: me === null ? null : partyName(me), ended, held: heldNow(),
  });
}
function showRightNow() {
  if (boardMode || document.hidden) { rejoining = !boardMode; return; } // still in a pocket: say it when it's looked at
  const line = tableRightNow();
  // The card only counts when it can be seen: on another tab (a fight opens
  // Combat by itself) its Scene panel is hidden, so the pop-up says it.
  const onCard = Boolean(line) && !$("catch-up").hidden && currentTab === "scene";
  $("catch-up-now").hidden = !onCard;
  if (!line) return;
  if (onCard) { $("catch-up-now").textContent = "Right now: " + line; return; }
  if (heldNow() && currentTab === "combat") return; // "The fight waits" is already on screen
  statusPop("👋 Welcome back. " + line, "status", false, 8000);
}

// One refresh at a time, but never stuck behind one that stopped answering:
// after SYNC_STALL a new refresh goes ahead, and the old one's late answer (or
// error) is dropped. The request itself also times out (TIMEOUTS.poll).
// A phone coming back (screen on, back to the tab or app, network back)
// refreshes at once (force), whatever was in flight when it went away: a
// phone's browser often leaves that request hanging (Dec 6: screens stayed
// behind until the tab was switched). A refresh running for SYNC_SLOW without
// an answer says RECONNECTING, so a screen that's behind shows it.
const SYNC_STALL = 9000;
const SYNC_SLOW = 4000;
let syncStarted = 0;
let syncRun = 0;
// Weak wifi and pockets: the every-1.5-seconds refresh (the "tick") eases off
// after refreshes that failed in a row (3, 6, then every 10 seconds) and, on
// a player's phone with the screen off or another app open, to every 6
// seconds (its turn chime still comes, a few seconds later). Any other
// refresh (after a post, back on the tab, the network back) goes at once,
// and the first answer puts the tick back to 1.5 seconds.
const SYNC_BACKOFF = [1500, 3000, 6000, 10000];
const SYNC_POCKET = 6000;
let syncFails = 0;
let syncNext = 0;
function syncDelay() {
  const backoff = SYNC_BACKOFF[Math.min(syncFails, SYNC_BACKOFF.length - 1)];
  return Math.max(backoff, document.hidden && !isHost && !boardMode ? SYNC_POCKET : 0);
}
const offlineText = () => navigator.onLine === false ? "OFFLINE" : "RECONNECTING";
async function sync(force = false) {
  if (!room || ended || ($("table").hidden && !boardMode)) return;
  if (force === "tick" && !syncing && Date.now() < syncNext) return;
  if (syncing && force !== true && Date.now() - syncStarted < SYNC_STALL) {
    if (Date.now() - syncStarted > SYNC_SLOW) { $("connection").textContent = offlineText(); $("connection").classList.remove("is-role"); rejoining = true; }
    return;
  }
  const run = ++syncRun;
  syncing = true;
  syncStarted = Date.now();
  try {
    const fresh = await backend.room(room);
    if (run !== syncRun) return;
    syncFails = 0;
    applyRoom(fresh);
    cacheRoom(fresh);
    aiDmTick();
    if (isHost) apBeat();
    if (currentTab === "dm") drawDmJump();
    if (rejoining) { rejoining = false; showRightNow(); }
  } catch (error) {
    if (run !== syncRun) return;
    // The server says the table is gone (ended, or idle for 3 days). It can
    // answer with 404 or 400 depending on the error code, so read the message.
    if (error.status === 404 || /ended or expired/i.test(error.message)) {
      ended = true;
      stopMic();
      $("notice").textContent = "This table has ended. Tables close after 3 days without any activity. The DM can start a new one from the home screen; a campaign's HP, spell slots, and story carry over.";
      $("scene").textContent = "Session ended.";
      $("history").replaceChildren();
      $("action-form").hidden = true;
      $("options").replaceChildren();
      for (const id of ["situation", "ask-dm"]) $(id).textContent = "";
      $("coach-controls").hidden = true;
      $("claude").hidden = true;
      $("character-library").hidden = true;
      $("host").hidden = true;
      $("party-editor").hidden = true;
      $("close-wrap").hidden = true;
      $("copy").hidden = true;
      $("tv").hidden = true;
      $("edit").hidden = true;
      $("connection").textContent = "ENDED"; $("connection").classList.remove("is-role");
      drawBoard();
    } else if (error.status === 401) {
      clearInterval(poll);
      poll = undefined;
      stopMic();
      showLobby("Sign in to join the table.");
    } else {
      syncFails += 1;
      $("connection").textContent = offlineText(); $("connection").classList.remove("is-role");
      rejoining = true;
    }
  } finally {
    if (run === syncRun) { syncing = false; syncNext = syncStarted + syncDelay() - 200; }
  }
}

// Draws the table from a room snapshot: the server's answer, or (cached) the
// copy saved on this phone, shown at once on a reload while the first request
// is still out. A cached snapshot never triggers actions (turn advancing).
// A table update redraws the Sheet, Moves and Combat cards. Whatever the
// player had open stays open, and the page stays where they were reading,
// unless the app moves them on purpose (a new tab, their turn's card).
let placeMoves = 0;
const detailsKey = item => (item.closest("[id]")?.id ?? "") + "|" + (item.querySelector("summary")?.textContent ?? "").trim();
function holdPlace() {
  const y = window.scrollY;
  const tab = currentTab;
  const moves = placeMoves;
  const open = new Set([...document.querySelectorAll("main details[open]")].map(detailsKey));
  return () => {
    for (const item of document.querySelectorAll("main details:not([open])")) if (open.has(detailsKey(item))) item.open = true;
    if (currentTab === tab && placeMoves === moves && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  };
}
function applyRoom(fresh, options) {
  const keep = state && !boardMode ? holdPlace() : null;
  try { applyRoomNow(fresh, options); } finally { keep?.(); }
}
// The built-in sheets as shipped, and the level-up numbers each character's
// saved sheet carries (proficiency, spell slots) put on top of them, so the
// Combat tab rolls the new bonuses and offers the new slots on every phone.
const baseSheets = structuredClone(sheets);
const shippedSheet = name => [...starterParty, ...heroes].find(member => member.name === name);
function applySheetNumbers(party) {
  for (const member of party) {
    if (!baseSheets[member.name]) continue;
    // Then the numbers the DM edited on the saved sheet, so the Attack card
    // rolls what "Edit character sheets" says.
    sheets[member.name] = sheetWithEdits(sheetWithNumbers(baseSheets[member.name], readNumbers(member.moves)), shippedSheet(member.name), member);
  }
}
// What the story last showed (its updates and posts). A refresh draws the
// story whenever the table's differs from it, so a step that fails partway
// through one refresh can't leave a new update undrawn for good: the next
// refresh draws it. Each step around the story runs on its own (step): one
// that throws is logged and the rest still run, the story included.
let drawnStory = null;
function step(run) {
  try { run(); } catch (error) { console.error(error); }
}
function applyRoomNow(fresh, { cached = false } = {}) {
  // The TV board only shows the table: even signed in as the DM it never
  // acts as host (no encounter publishing, no automatic turn advancing).
  const asHost = Boolean(fresh.isHost) && !boardMode;
  const hostChanged = asHost !== isHost;
  const rosterChanged = JSON.stringify(state?.party) !== JSON.stringify(fresh.party);
  // Against what the story last showed, not the last snapshot: see drawnStory.
  const story = JSON.stringify([fresh.scenes, fresh.actions]);
  const scenesChanged = story !== drawnStory;
  const previous = state;
  const previousCached = stateCached;
  state = fresh;
  stateCached = cached;
  step(() => { if (rosterChanged || !previous) applySheetNumbers(fresh.party ?? []); });
  step(() => { if (!previous) { drawAlerts(); drawTonight(); } });
  step(() => { if (asHost && rosterChanged) keepCampaignParty(); });
  // Hurt by someone else while concentrating (the DM applied an enemy's hit).
  // Not against a cached snapshot: that damage may be hours old.
  step(() => { if (previous && !previousCached && playsHere()) checkRemoteDamage(previous, fresh); });
  step(() => { if (!previousCached && playsHere()) conditionsFromStory(fresh); });
  step(() => { checkHpUndo(); });
  step(() => { if (!previousCached && playsHere()) checkOpportunities(fresh); });
  step(() => { if (!previousCached && playsHere()) checkReactionAsks(fresh); });
  step(() => { if (!cached) checkBlasts(fresh); });
  step(() => { if (!boardMode) popStatusChanges(fresh, cached); });
  // A cached scene can render before the journal; fetch it on the first live poll.
  step(() => { if (!cached && (!journalLoaded || !previous || scenesChanged)) loadJournal(); });
  // A fight just began: the sky it opens under counts (weather and night).
  step(() => { if (!cached && fresh.combat && !previous?.combat) { journalAt = 0; loadJournal(); } });
  step(() => { if (!cached) { rememberEffects(fresh); catchUpEffects(); } });
  step(() => { if (!cached && fresh.combat) loadMap(); else if (!fresh.combat && Object.keys(mapTokens).length) { mapTokens = {}; mapPick = null; } });
  step(() => { if (!cached && asHost) applyInventoryRequests(fresh).then(() => drawInventory()); });
  step(() => { if (!cached && asHost) settleReactionAnswers(fresh); });
  step(() => { if (!cached && asHost && previous) followFight(previous, fresh); });
  step(() => { if (!cached && asHost) writeFlourishes(fresh); });
  step(() => { if (!cached && asHost) checkBosses(); });
  step(() => { if (asHost && $("boss").open) drawBossForm(); });
  step(() => { if (asHost && $("shop").open) drawShop(); });
  step(() => { if (asHost && $("npc").open) drawNpc(); });
  step(() => { if (asHost && $("riddle").open) drawRiddle(); });
  step(() => { if (asHost && $("vote").open) drawVoteHost(); });
  step(() => { if (asHost && $("tavern").open) drawTavernHost(); });
  step(() => { if (asHost && $("camp").open) drawCampHost(); });
  step(() => { if (!boardMode) { drawBallot(); drawTavern(); drawCamp(); drawInspiration(); drawTwist(); drawRoundCall(); } });
  step(() => { if (asHost) { drawFlourish(); if ($("loot").open) drawLootForm(); if ($("whisper").open) drawWhisperForm(); } });
  step(() => { if (boardMode) drawBoardMood(cached); else { drawMoodBar(); drawSecrets(cached); } });
  step(() => { if (boardMode) { drawBoardStands(cached); drawStandsBar(); takeSeat(); } else drawStandsLink(); });
  step(() => drawInventory());
  step(() => { drawSideQuest(); loadSideQuest(); });
  step(() => { if (!cached) concentrationEndsAtZero(); });
  step(() => { if (boardMode) queueMicrotask(drawBoard); });
  step(() => {
    if (JSON.stringify(previous?.combat) !== JSON.stringify(fresh.combat)) combatChanged(previous, previousCached);
    else if (JSON.stringify(previous?.hp) !== JSON.stringify(fresh.hp) || previous?.hpUnavailable !== fresh.hpUnavailable) drawCombat();
  });
  step(() => { if (!cached) fightHoldChanged(previous, previousCached); }); // paused, or picked back up
  step(() => { if (previous && JSON.stringify(previous.resources) !== JSON.stringify(fresh.resources) && !rosterChanged && !scenesChanged) showOptions(); });
  step(() => { if (hostChanged) setHost(asHost); });
  step(() => { if (!previous) rememberTable(room); });
  // A character added or removed shifts the list: keep playing the same one.
  const playing = rosterChanged && previous ? previous.party?.[Number($("character").value)]?.name ?? null : null;
  step(() => { if (rosterChanged || hostChanged) drawRoster(playing); });
  step(() => { if (rosterChanged || hostChanged) drawJoin(); });
  step(() => drawFirstSteps());
  // After drawRoster: it restores which character this phone plays, which
  // decides the split-party updates it heard.
  step(() => { if (!boardMode && !cached) catchUp(fresh); });
  step(() => { if (!boardMode && !cached) drawLastTime(); });
  step(() => { if (!cached) drawNextNote(); });
  step(() => { if (!cached) drawHeroCard(); });
  if (scenesChanged) {
    step(() => popMyAwards(previous, cached || previousCached));
    step(() => popMyInspiration(previous, cached || previousCached));
    step(() => { if (previous && previous.scenes?.at(-1)?.id !== state.scenes.at(-1)?.id && myScene()?.id === state.scenes.at(-1)?.id) flashScene(); });
    step(() => { renderStory(); drawnStory = story; });
  }
  step(() => { $("action-form").hidden = !backend.postAction || !Array.isArray(state.actions) || ended; });
  step(() => { if ($("party-actions").hidden === (isHost && Boolean(backend.postAction) && Array.isArray(state.actions))) drawPartyActions(); });
  step(() => { if (rosterChanged || scenesChanged) showOptions(); });
  step(() => { if (scenesChanged && !rosterChanged) drawHitInbox(); });
  step(() => { if (scenesChanged && state.combat) drawEffects(); }); // a timer started or ended in the story
  step(() => { if (scenesChanged && attackFlow.step === "waiting") drawAttack(); }); // the DM's call on a to-hit roll
  step(() => { if (!cached) { settleCall(); keepAwake(); } });
  step(() => drawTurnBar());
  step(() => drawExplore());
  step(() => { if (!cached) handleTurnEnds(); }); // also retries one whose publish failed
  step(() => {
    if (!isPractice()) return;
    $("practice-banner").hidden = false;
    setText("practice-banner", isNewGame() ? "NEW GAME · a separate story. Nothing here touches the campaign or its history."
      : "PRACTICE TABLE · test freely. Nothing here is added to the campaign history.");
    setText("table-code", " · " + tableLabel(room).toUpperCase() + " · " + tableKind());
  });
  // A new game isn't the campaign: its header (and the TV board's) says so.
  step(() => drawKeepOpen());
  step(() => {
    if (!isNewGame()) return;
    setText("table-kind", "GAME SESSION");
    setText("table-title", "A New Adventure");
    setText("board-title", "A NEW ADVENTURE");
  });
  step(() => { if (typeof state.historyChars === "number") $("history-size").textContent = "· " + describeSize(state.historyChars); });
  setText("connection", cached ? "CATCHING UP" : isHost ? "HOST" : "PLAYER");
  $("connection").classList.toggle("is-role", !cached); // just the role: dropped on narrow phones
  step(() => { if (!cached) sayHere(); });
  step(() => drawHere());
}
// The latest snapshot, kept on this phone for a fast reload (written only
// when it changed; dropped after the table's 8 idle hours).
const roomCacheKey = () => "dnd-room-cache:" + room;
let stateCached = false;
// Tables close after 3 days idle (dnd_live_room / worker roomAge).
const tableAge = 3 * 24 * 60 * 60 * 1000;
let cachedText = "";
function cacheRoom(fresh) {
  const text = JSON.stringify(fresh);
  if (text === cachedText) return;
  cachedText = text;
  storage.set(roomCacheKey(), JSON.stringify({ at: Date.now(), state: fresh }));
}
function showCachedRoom() {
  if (state) return;
  const saved = readJson(roomCacheKey(), null);
  if (!saved?.state?.party || Date.now() - saved.at > tableAge) return;
  try {
    applyRoom(saved.state, { cached: true });
  } catch (error) {
    // Start over from the server's answer, host controls included: leaving
    // isHost set would stop the live answer from showing the DM tab.
    console.error(error);
    state = undefined;
    setHost(false);
  }
}

function flashScene() {
  // In a fight the Combat tab shows the update too.
  if (currentTab !== "scene" && !(currentTab === "combat" && state?.combat)) $("tab-scene").classList.add("has-news");
  const panel = document.querySelector(".scene-panel");
  panel.classList.remove("fresh");
  void panel.offsetWidth;
  panel.classList.add("fresh");
}

function setDraft(value) {
  $("draft").value = value.slice(0, 1500);
  noteDraftStart();
}
// Player posts that arrive while the DM is writing an update would land under
// "Earlier updates" the moment it's published, unseen. Remember the newest
// post the DM had when this draft started; anything newer stays in Since then
// on the DM's phone, marked, until the next update.
let draftActionMark = null;
const maxActionId = () => Math.max(0, ...(state?.actions ?? []).map(action => Number(action.id) || 0));
const writtenOverKey = () => "dnd-written-over:" + room;
function noteDraftStart() {
  if (!$("draft").value.trim()) draftActionMark = null;
  else if (draftActionMark === null) draftActionMark = maxActionId();
}

function addPendingSpeech() {
  if (!editId && pendingSpeech) {
    const combined = [$("draft").value.trim(), pendingSpeech].filter(Boolean).join(" ");
    setDraft(combined);
    pendingSpeech = combined.slice(1500).trim();
  }
}

function clearPublishTimers() {
  clearTimeout(publishTimer);
  clearTimeout(publishDeadline);
  publishDeadline = undefined;
}

// Phones finalize speech on short pauses, which published fragments like
// "The". Wait for a real pause, hold drafts under five words until the DM has
// been quiet for a while, and cap continuous speech at one update every ~9 s.
function queuePublish(delay) {
  clearTimeout(publishTimer);
  if ($("auto").checked && !editId && !ended && !sceneTo()) {
    const words = $("draft").value.trim().split(/\s+/).filter(Boolean).length;
    const short = words < 5;
    publishTimer = setTimeout(() => publish(true), short ? Math.max(delay, 7000) : delay);
    if (!short) publishDeadline ??= setTimeout(() => publish(true), 9000);
  }
}

async function publish(automatic = false) {
  if (writing || ended || (automatic && (!$("auto").checked || editId))) return;
  // Speech never goes out privately on its own: with To set to part of the
  // party, the transcript waits in the draft for the DM's Publish update.
  if (automatic && sceneTo()) { $("manual-controls").open = true; return; }
  const text = $("draft").value.trim();
  if (!text) {
    if (!automatic) {
      $("manual-controls").open = true;
      $("notice").textContent = "Type the update in the box first, then tap Publish update.";
      $("draft").focus();
    }
    return;
  }
  clearPublishTimers();
  const id = editId;
  // A new update goes to the group picked under To (an edit keeps its own line).
  const to = id ? null : sceneTo();
  const fixed = correctTranscript(text, speechFixes()); // names the mic misheard ("maze" → mage)
  const posted = to ? addressScene(fixed, to) : fixed;
  if (posted.length > 1500) {
    $("notice").textContent = "Too long with the To line: trim " + (posted.length - 1500) + " characters.";
    return;
  }
  const mark = draftActionMark ?? maxActionId();
  const previousScene = state?.scenes?.at(-1)?.id ?? null; // before a poll can bring in the new one
  writing = true;
  $("publish").disabled = true;
  try {
    await backend.postScene(room, posted, id);
    // Only the update published here counts: the one right after this scene.
    if (!id) storage.set(writtenOverKey(), JSON.stringify({ after: mark, previous: previousScene }));
    draftActionMark = null;
    if ($("draft").value.trim() === text) setDraft("");
    else if (!id && $("draft").value.startsWith(text + " ")) setDraft($("draft").value.slice(text.length + 1));
    editId = undefined;
    $("cancel").hidden = true;
    $("publish").textContent = "Publish update";
    $("notice").textContent = "";
    if (id) restoreDraft();
    if (pendingSpeech) addPendingSpeech();
    await sync();
    if (!editId && $("draft").value.trim() && lastFinal) queuePublish(1200);
  } catch (error) {
    $("manual-controls").open = true;
    $("notice").textContent = "Update still in the draft. " + error.message;
  } finally {
    writing = false;
    $("publish").disabled = false;
  }
}

// Phones lock their screens and stop speech recognition when the browser
// leaves the foreground, so a host on a phone holds a screen wake lock while
// listening and resumes listening when the tab comes back.
// The autopilot runs on the host's screen, so that screen holds a wake lock
// too: a phone that locks itself stops the autopilot until it's picked up.
let wakeLock;
let wakeAsking = false;
let resumeOnReturn = false;
async function holdScreen() {
  if (!("wakeLock" in navigator) || document.hidden || wakeLock || wakeAsking) return;
  wakeAsking = true;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => { wakeLock = undefined; });
  } catch {} finally {
    wakeAsking = false;
  }
}
function releaseScreen() {
  wakeLock?.release().catch(() => {});
  wakeLock = undefined;
}

// A player's phone that has gone to sleep can't chime: in a fight, it stays
// awake while the app is on the screen.
function keepAwake() {
  if (boardMode || isHost || !state) return;
  if (state.combat && !ended && alertsOn()) holdScreen();
  else if (!listening) releaseScreen();
}

function stopMic() {
  listening = false;
  clearTimeout(restartTimer);
  try { recognition?.stop(); } catch {}
  releaseScreen();
  $("mic").textContent = "Start listening";
  $("host").classList.remove("listening");
}

function startMic() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!isSecureContext || !SpeechRecognition) {
    $("mic-status").textContent = "Voice capture needs Chrome (Android or computer) or Safari (iPhone) on an https:// link or localhost. You can still type updates below.";
    $("manual-controls").open = true;
    return;
  }
  clearTimeout(restartTimer);
  listening = true;
  const speech = new SpeechRecognition();
  recognition = speech;
  speech.lang = "en-US";
  speech.interimResults = true;
  speech.continuous = true;
  speech.onstart = () => {
    if (recognition === speech) $("mic-status").textContent = "Listening for the DM…";
  };
  speech.onresult = event => {
    if (recognition !== speech || ended) return;
    const interim = [];
    const final = [];
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      (result.isFinal ? final : interim).push(result[0].transcript.trim());
    }
    if (interim.length) {
      clearTimeout(publishTimer);
      $("mic-status").textContent = "Hearing: " + interim.join(" ");
    }
    if (final.length) {
      if (!interim.length) $("mic-status").textContent = "Listening for the DM…";
      lastFinal = Date.now();
      pendingSpeech = [pendingSpeech, final.join(" ")].filter(Boolean).join(" ").slice(0, 3000);
      addPendingSpeech();
      queuePublish(interim.length ? 3500 : 2500);
    }
  };
  speech.onerror = event => {
    if (recognition !== speech || event.error === "no-speech" || event.error === "aborted") return;
    stopMic();
    $("mic-status").textContent = ["not-allowed", "service-not-allowed"].includes(event.error)
      ? "The browser blocked the mic. Allow microphone access for this site, then tap Start listening."
      : "Mic stopped (" + event.error + "). Check the connection and audio input, then tap Start listening.";
  };
  speech.onend = () => {
    if (recognition !== speech) return;
    if (lastFinal && $("draft").value.trim()) queuePublish(1050);
    if (listening) restartTimer = setTimeout(startMic, 450);
  };
  try {
    speech.start();
    holdScreen();
    $("mic").textContent = "Stop listening";
    $("host").classList.add("listening");
    $("mic-status").textContent = "Opening microphone…";
  } catch {
    stopMic();
    $("mic-status").textContent = "Couldn't open the microphone. Tap Start listening to try again.";
  }
}

$("mic").onclick = () => {
  resumeOnReturn = false;
  if (listening) {
    stopMic();
    $("mic-status").textContent = "Microphone paused.";
  } else startMic();
};
$("auto").onchange = () => {
  if (!$("auto").checked) {
    clearPublishTimers();
    $("manual-controls").open = true;
  }
  else if (lastFinal && $("draft").value.trim()) queuePublish(1000);
};
$("draft").oninput = () => { clearPublishTimers(); noteDraftStart(); };
// The update box stays open or closed the way the DM left it (open by default).
const MANUAL_KEY = "dnd-manual-open";
$("manual-controls").open = storage.get(MANUAL_KEY) !== "0";
$("manual-controls").addEventListener("toggle", () => storage.set(MANUAL_KEY, $("manual-controls").open ? "1" : "0"));
$("publish").onclick = () => publish();
let savedDraft = "";
$("edit").onclick = () => {
  const latest = state?.scenes.at(-1);
  if (!latest) return;
  openStoryEditor($("scene-current"), { kind: "scene", id: latest.id, text: latest.text });
};
function restoreDraft() {
  if (savedDraft) {
    setDraft([savedDraft, $("draft").value].filter(Boolean).join(" "));
    savedDraft = "";
  }
}
$("cancel").onclick = () => {
  editId = undefined;
  setDraft("");
  restoreDraft();
  addPendingSpeech();
  $("cancel").hidden = true;
  $("publish").textContent = "Publish update";
};
$("character").onchange = () => { newHeroCall(); drawTurnBar(); showOptions(); sayHere(); drawFirstSteps(); drawHeroCard(); drawInventory(); drawSideQuest(); loadSideQuest(); if (state && !isHost) renderStory(); }; // a split party: each character has its own scene
$("ask-claude").onclick = () => askClaude();
async function copyForChat(wholeParty) {
  const character = selectedCharacter();
  if (!character || ended) return;
  const me = withoutSpent(character, spentFor(Number($("character").value)));
  let prompt = coachingPrompt(me, state.scenes);
  let partial = false;
  if (wholeParty) {
    // The room read keeps only the latest updates: fetch the whole session.
    const log = backend.sessionLog ? await backend.sessionLog(room).catch(() => null) : null;
    partial = !log;
    prompt = partyPrompt(me, state.party, log?.scenes ?? state.scenes, log?.actions ?? state.actions ?? [], { partial });
  }
  try {
    await navigator.clipboard.writeText(prompt);
    $("coach-status").textContent = (wholeParty ? "Copied the scene and the whole party" + (partial ? " (latest updates only)." : ".") : "Copied.")
      + " Paste into your D&D chat for a deeper answer.";
  } catch {
    window.prompt("Copy this prompt into your D&D chat", prompt);
  }
}
$("copy-coach").onclick = () => copyForChat(false);
$("copy-party").onclick = () => copyForChat(true);
$("copy").onclick = async () => {
  const shareLink = async href => {
    if (!navigator.share || !matchMedia("(pointer: coarse)").matches) return false;
    try {
      await navigator.share({ title: "D&D Table Live", text: "Join the table and pick your character:", url: href });
    } catch (error) {
      if (error.name !== "AbortError") return false;
    }
    return true;
  };
  const link = new URL("?room=" + room, location.href);
  if (["localhost", "127.0.0.1"].includes(link.hostname)) {
    try {
      const { origin } = await fetch("/api/local-player-origin").then(response => response.json());
      if (origin) {
        const player = new URL(origin);
        link.host = player.host;
      }
    } catch {}
  }
  if (await shareLink(link.href)) return;
  try {
    await navigator.clipboard.writeText(link.href);
    $("notice").textContent = "Player link copied. Send it to the table.";
  } catch {
    window.prompt("Copy this player link", link.href);
  }
};
$("party-form").onsubmit = async event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const button = event.submitter;
  button.disabled = true;
  try {
    // Every character on the form (one to eight), not a fixed five.
    const count = [...data.keys()].filter(key => /^name\d+$/.test(key)).length;
    const party = Array.from({length: count}, (_, index) => Object.fromEntries(
      ["name", "role", "moves"].map(key => [key, key === "moves" ? tidyMoves(data.get(key + index)) : data.get(key + index)])
    ));
    // The full sheet, HP, and resources all follow the name: say so before a
    // rename quietly drops them.
    const renamed = party.map((entry, index) => [state.party[index]?.name, String(entry.name ?? "").trim()])
      .filter(([before, after]) => before && after && before !== after && (sheets[before] || hpRecord(state.party.findIndex(character => character.name === before)) || state.resources?.[before]));
    if (renamed.length && !window.confirm(renamed.map(([before, after]) => before + " → " + after).join("\n")
      + "\n\nThe full sheet, HP, and spell slots are kept by name, so a renamed character starts without them (rename back to get them again). Save anyway?")) return;
    // The AC saved with a character's HP wins over their sheet's, so a new AC
    // on the role line goes there too.
    const armored = party.map((entry, index) => ({ index, ac: String(entry.name ?? "").trim() === state.party[index]?.name && hpRecord(index)?.ac ? editedAc(state.party[index], entry) : null })).filter(({ ac }) => ac);
    await backend.saveParty(room, party);
    for (const { index, ac } of armored) if (hpRecord(index).ac !== ac) await saveHp(index, { ...hpRecord(index), ac }, $("notice"));
    $("notice").textContent = "Character sheets updated.";
    await sync();
  } catch (error) {
    $("notice").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
// Keep this table open (host, hosted only): off the 3-day idle limit.
function drawKeepOpen() {
  $("keep-wrap").hidden = !isHost || !backend.keepOpen || typeof state?.keep !== "boolean";
  if (!$("keep-wrap").hidden && document.activeElement !== $("keep-open")) $("keep-open").checked = state.keep;
}
$("keep-open").onchange = async () => {
  const keep = $("keep-open").checked;
  $("keep-open").disabled = true;
  try {
    await backend.keepOpen(room, keep);
    state.keep = keep;
    $("notice").textContent = keep ? "This table stays open until you end it." : "This table closes again after 3 days without activity.";
  } catch (error) {
    $("keep-open").checked = !keep;
    $("notice").textContent = error.message;
  } finally {
    $("keep-open").disabled = false;
  }
};
$("close").onclick = async () => {
  if (!window.confirm(isNewGame() ? "End this game for everyone? Its story, HP and journal are deleted. Your campaign isn't affected."
    : isPractice() ? "End this practice table? Nothing from it is saved."
    : "End this table for everyone? Its updates and character entries will be deleted.")) return;
  const save = !isPractice() && Boolean(backend.endTable) && state?.scenes.length > 1
    && window.confirm("Add this session's updates to the campaign history first, so Claude remembers them next time?");
  stopMic();
  try {
    if (backend.endTable) await backend.endTable(room, save);
    else await backend.closeRoom(room);
    location.href = "./";
  } catch (error) {
    $("notice").textContent = error.message;
  }
};
// ── Export for ChatGPT: history + sheets + this table, as one text file ──
function sheetForExport(character) {
  const { ready, check } = characterAbilities(character);
  return [
    "### " + character.name + (character.role ? " (" + character.role + ")" : ""),
    "Ready (used in play or confirmed):",
    ...(ready.length ? ready.map(line => "- " + line) : ["- none recorded"]),
    "Check with the DM before using:",
    ...(check.length ? check.map(line => "- " + line) : ["- none"])
  ].join("\n");
}
$("export-chatgpt").onclick = async () => {
  const button = $("export-chatgpt");
  button.disabled = true;
  try {
    const history = $("history-text").value.trim() || await backend.history(room) || "";
    const today = new Date().toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" });
    // The room read keeps only the latest 30 updates: export the whole session.
    const log = backend.sessionLog && !isPractice() ? await backend.sessionLog(room).catch(() => null) : null;
    const updates = isPractice() ? [] : (log?.scenes ?? state.scenes).map(scene =>
      "- [" + new Date(scene.created).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + "] " + pauseShown(scene.text));
    const text = [
      "D&D CAMPAIGN EXPORT: THE ONYX JEWEL (" + today + ", from D&D Table Live)",
      "",
      "How to use this: it's our full campaign record. Read it, then continue helping me as a player in this campaign from where the latest updates leave off. Treat \"Check with the DM\" abilities as unconfirmed, never decide outcomes for the DM, and keep track of names, places, and open threads below.",
      "",
      "== CAMPAIGN HISTORY ==",
      history || "(none saved yet)",
      "",
      "== CURRENT CHARACTER SHEETS ==",
      ...state.party.map(sheetForExport).flatMap(sheet => [sheet, ""]),
      "== THIS TABLE'S UPDATES (newest last; live speech-to-text, may have errors) ==",
      ...(updates.length ? updates : ["(none, or a practice table)"])
    ].join("\n");
    const name = "onyx-jewel-campaign-" + new Date().toISOString().slice(0, 10) + ".txt";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
    $("export-status").textContent = "Downloaded " + name + (copied ? " and copied it" : "") +
      ". In ChatGPT, attach the file (or paste) and say: \"This is our campaign so far, pick up from here.\"";
  } catch (error) {
    $("export-status").textContent = error.message || "Export failed. Try again.";
  } finally {
    button.disabled = false;
  }
};

// ── Campaign history (hosted only) ──
const describeSize = chars => chars ? "about " + Math.max(1, Math.round(chars / 6)).toLocaleString() + " words" : "empty";
let historyLoaded = false;
function countHistory() {
  $("history-count").textContent = describeSize($("history-text").value.trim().length) + " · up to about 65,000 words";
}
$("history-editor").ontoggle = async () => {
  if (!$("history-editor").open || historyLoaded) return;
  try {
    $("history-text").value = await backend.history(room) ?? "";
    $("history-text").placeholder = "Paste session notes, recaps, or a chat export here.";
    historyLoaded = true;
    countHistory();
  } catch (error) {
    $("history-count").textContent = error.message;
  }
};
$("history-text").oninput = countHistory;

// ── The campaign storybook (host): the campaign history as a book, a page a
// chapter (src/storybook.js), to read back at the table or print as a
// keepsake. Each chapter shows its mood's emblem. A painted picture comes
// from the paid dnd-storybook-art service, which is off unless the server
// turns pictures on (a project secret), and paints only when the host taps Paint
// (capped per month on the server). Pictures already painted show for free. ──
const MOOD_EMBLEMS = { calm: "📜", warm: "🍺", wild: "🌲", sea: "🌊", cold: "❄️", fire: "🔥", dark: "💀" };
const book = { chapters: [], page: 0, art: new Map(), enabled: false, painting: new Set(), status: new Map() };
async function openBook() {
  $("book-open").disabled = true;
  try {
    // What's in the editor when it's been loaded (it may not be saved yet).
    const history = historyLoaded ? $("history-text").value : await backend.history(room) ?? "";
    book.chapters = bookChapters(history);
    book.page = 0;
    book.art = new Map();
    book.status = new Map();
    book.enabled = false;
    document.body.classList.add("book-open");
    $("book").hidden = false;
    drawBook();
  } catch (error) {
    $("history-count").textContent = error.message;
  } finally {
    $("book-open").disabled = false;
  }
}
function closeBook() {
  $("book").hidden = true;
  document.body.classList.remove("book-open");
}
function bookPageOf(chapter, index) {
  const page = element("article", "book-page");
  page.dataset.page = String(index + 1);
  page.append(element("p", "book-kicker", "Chapter " + (index + 1) + (chapter.date ? " · " + chapter.date : "")),
    element("h2", "book-title", chapter.title || "Untitled"));
  const figure = element("figure", "book-art");
  const image = book.art.get(index);
  if (image) {
    const picture = document.createElement("img");
    picture.src = "data:image/jpeg;base64," + image;
    picture.alt = "A painting of " + (chapter.title || "this chapter");
    figure.append(picture);
  } else {
    figure.classList.add("is-emblem");
    figure.append(element("span", "book-emblem", MOOD_EMBLEMS[sceneMood(chapter.story.join(" "))] ?? MOOD_EMBLEMS.calm));
    if (book.enabled && chapter.story.length && !book.status.get(index)?.startsWith("Save the history")) {
      const paint = element("button", "ghost book-paint", book.painting.has(index) ? "Painting…" : "✨ Paint this chapter");
      paint.type = "button";
      paint.disabled = book.painting.has(index);
      paint.onclick = () => paintChapter(index);
      figure.append(paint, element("figcaption", "fineprint", "A paid picture (a few cents), kept for next time. The server caps how many a month."));
    }
  }
  if (book.status.get(index)) figure.append(element("figcaption", "fineprint", book.status.get(index)));
  page.append(figure);
  const story = element("div", "book-story");
  for (const paragraph of chapter.story) story.append(element("p", "", paragraph));
  page.append(story);
  for (const [label, items] of [["Open threads", chapter.threads], ["Who we met", chapter.people]]) {
    if (!items.length) continue;
    const aside = element("aside", "book-aside");
    aside.append(element("h3", "", label));
    const list = document.createElement("ul");
    list.append(...items.map(item => element("li", "", item)));
    aside.append(list);
    page.append(aside);
  }
  return page;
}
function drawBook() {
  const cover = element("article", "book-page book-cover");
  cover.dataset.page = "0";
  const party = (state?.party ?? []).map(member => member.name.replace(/^The /, ""));
  cover.append(element("p", "book-kicker", "The chronicle of"), element("h1", "book-title", $("table-title").textContent || "Our Campaign"),
    ...(party.length ? [element("p", "book-party", party.join(" · "))] : []),
    element("p", "book-count", book.chapters.length ? book.chapters.length + (book.chapters.length === 1 ? " chapter" : " chapters")
      : "No chapters yet. Use \"Write tonight's chapter\" (or add \"## date — title\" headings to the history) and they'll appear here."));
  renderInto($("book-pages"), [cover, ...book.chapters.map(bookPageOf)]);
  showBookPage(book.page, false);
}
function showBookPage(page, scroll = true) {
  const last = book.chapters.length;
  book.page = Math.max(0, Math.min(last, page));
  $("book-where").textContent = book.page ? "Chapter " + book.page + " of " + last : "Cover";
  $("book-prev").disabled = book.page === 0;
  $("book-next").disabled = book.page >= last;
  for (const node of $("book-pages").children) node.classList.toggle("is-shown", node.dataset.page === String(book.page));
  if (scroll) $("book-pages").scrollTop = 0;
  if (book.page) lookForArt(book.page - 1);
}
// A kept picture for this chapter (free), and whether the server paints new ones.
async function lookForArt(index) {
  if (!backend.storyArt || book.art.has(index) || book.status.has(index)) return;
  book.status.set(index, "");
  try {
    const found = await backend.storyArt(room, index, chapterSign(book.chapters[index]), false);
    book.enabled = Boolean(found?.enabled);
    if (found?.image) book.art.set(index, found.image);
  } catch (error) {
    // An unsaved edit: no picture until the history is saved. No picture
    // service (not deployed, or not reachable): the emblem stays.
    if (error.status === 404 || error.status === 409) book.status.set(index, "Save the history to see or paint this chapter's picture.");
  }
  if (!$("book").hidden) redrawBookPage(index);
}
async function paintChapter(index) {
  if (book.painting.has(index)) return;
  book.painting.add(index);
  book.status.set(index, "Painting (up to a minute)…");
  redrawBookPage(index);
  try {
    const made = await backend.storyArt(room, index, chapterSign(book.chapters[index]), true);
    if (made?.image) { book.art.set(index, made.image); book.status.set(index, ""); }
  } catch (error) {
    if (error.status === 503) book.enabled = false;
    book.status.set(index, error.message);
  } finally {
    book.painting.delete(index);
    if (!$("book").hidden) redrawBookPage(index);
  }
}
function redrawBookPage(index) {
  const old = $("book-pages").querySelector('[data-page="' + (index + 1) + '"]');
  if (!old || !book.chapters[index]) return;
  const page = bookPageOf(book.chapters[index], index);
  page.classList.toggle("is-shown", old.classList.contains("is-shown"));
  old.replaceWith(page);
}
$("book-open").onclick = () => openBook();
$("book-close").onclick = closeBook;
$("book-prev").onclick = () => showBookPage(book.page - 1);
$("book-next").onclick = () => showBookPage(book.page + 1);
$("book-print").onclick = () => window.print();
document.addEventListener("keydown", event => {
  if ($("book").hidden) return;
  if (event.key === "Escape") closeBook();
  else if (event.key === "ArrowRight") showBookPage(book.page + 1);
  else if (event.key === "ArrowLeft") showBookPage(book.page - 1);
});

$("history-files").onchange = async event => {
  const parts = await Promise.all([...event.target.files].map(async file => "## " + file.name + "\n" + (await file.text()).trim()));
  $("history-text").value = [$("history-text").value.trim(), ...parts].filter(Boolean).join("\n\n");
  event.target.value = "";
  countHistory();
  $("history-count").textContent += " · not saved yet";
};
$("history-save").onclick = async () => {
  const button = $("history-save");
  button.disabled = true;
  try {
    const chars = await backend.saveHistory(room, $("history-text").value);
    $("history-count").textContent = "Saved, " + describeSize(chars) + ". Claude uses it from the next question.";
    $("history-size").textContent = "· " + describeSize(chars);
  } catch (error) {
    $("history-count").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};

// ── Tonight's checklist (host): the few things that make a night start and
// end well, each one tap to the tool that does it. Ticks are kept per table. ──
const TONIGHT = () => "dnd-tonight:" + room;
function jumpTo(id) {
  const chip = document.querySelector('#dm-jump [data-jump="' + id + '"]');
  if (chip) chip.click();
  else $(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}
const TONIGHT_STEPS = [
  { id: "share", text: "Send the players the table link", go: "Share link", run: () => $("copy").click() },
  { id: "tv", text: "Put the TV board up on the big screen", go: "Open board", run: () => $("tv").click() },
  { id: "hp", text: "Check everyone's HP and spell slots from last time", go: "Party HP", run: () => jumpTo("party-hp") },
  { id: "previously", text: "Open with a \"previously on…\"", go: "Do it", run: () => aiDmEnabled() ? document.querySelector('#ai-dm-moves [data-move="previously"]')?.click() : openRecap() },
  { id: "camp", text: "At the end: make camp, so everyone has something to do until next time", go: "Make camp", run: () => { $("camp").open = true; $("camp").scrollIntoView({ behavior: "smooth", block: "start" }); }, only: () => votePlay() },
  { id: "chapter", text: "At the end: write tonight's chapter into the history", go: "Chapter", run: () => { $("history-editor").open = true; jumpTo("history-editor"); }, only: () => !isPractice() && backend.saveHistory }
];
function drawTonight() {
  const shown = isHost && !boardMode && !ended && Boolean(state);
  $("tonight").hidden = !shown;
  if (!shown) return;
  const done = new Set(readJson(TONIGHT(), []));
  const steps = TONIGHT_STEPS.filter(step => !step.only || step.only());
  $("tonight-count").textContent = "· " + steps.filter(step => done.has(step.id)).length + " of " + steps.length;
  $("tonight-steps").replaceChildren(...steps.map(step => {
    const item = document.createElement("li");
    item.classList.toggle("is-done", done.has(step.id));
    const tick = document.createElement("input");
    tick.type = "checkbox";
    tick.checked = done.has(step.id);
    tick.setAttribute("aria-label", step.text);
    tick.onchange = () => markTonight(step.id, tick.checked);
    const go = element("button", "ghost", step.go);
    go.type = "button";
    go.onclick = () => { step.run(); markTonight(step.id, true); };
    item.append(tick, element("span", "", step.text), go);
    return item;
  }));
}
function markTonight(id, on) {
  const done = new Set(readJson(TONIGHT(), []));
  if (on) done.add(id); else done.delete(id);
  storage.set(TONIGHT(), JSON.stringify([...done]));
  drawTonight();
}

// ── Inventory (Sheet tab): the character's 🎒 items and 💰 gold, from their
// sheet. A player's change is a story line ("🎒 uses Potion of Healing"); the
// host's phone applies it to the sheets. The host (or a table without story
// lines) applies it straight away. ──
function drawInventory() {
  const index = Number($("character").value);
  const member = state?.party?.[index];
  $("inventory").hidden = !member || !playsHere() || ended;
  if ($("inventory").hidden) return;
  const { gold, items } = readInventory(member.moves);
  $("inv-gold").textContent = String(gold);
  const others = state.party.filter((_, at) => at !== index);
  $("inv-items").replaceChildren(...(items.length ? items.map(item => {
    const line = document.createElement("li");
    const row = document.createElement("div");
    row.className = "action-row";
    const use = element("button", "ghost", "Use");
    use.type = "button";
    use.onclick = () => inventoryAsk("🎒 uses " + item.name);
    const give = document.createElement("select");
    give.setAttribute("aria-label", "Give " + item.name + " to");
    give.append(new Option("Give to…", ""), ...others.map(other => new Option(other.name.replace(/^The /, ""), other.name)));
    give.onchange = () => { if (give.value) inventoryAsk("🎒 gives " + item.name + " to " + give.value); };
    const drop = element("button", "quiet", "Drop");
    drop.type = "button";
    drop.onclick = () => confirmTap(drop, "Drop it?") && inventoryAsk("🎒 drops " + item.name);
    row.append(use, ...(others.length ? [give] : []), drop);
    line.append(element("strong", "", "🎒 " + item.name), ...(item.detail ? [element("span", "fineprint", item.detail)] : []), row);
    return line;
  }) : [element("li", "fineprint", "Nothing yet. Loot from the DM lands here.")]));
}
async function inventoryAsk(text) {
  const index = Number($("character").value);
  const who = partyName(index);
  const request = inventoryRequest(text);
  // Checked here first, so a player hears "not enough gold" right away.
  const check = applyInventory(state.party.map(({ name, role, moves }) => ({ name, role, moves })), who, request);
  if (!check.party) { $("inv-status").textContent = check.note; return; }
  try {
    // One path: the story line, which the host's phone applies (the host's own
    // too). A table without story lines (the local server) saves at once.
    if (backend.postAction) {
      await backend.postAction(room, index, text);
      $("inv-status").textContent = isHost ? check.note : "Sent: the DM's phone updates your sheet.";
    } else {
      await backend.saveParty(room, check.party);
      $("inv-status").textContent = check.note;
    }
    await sync();
  } catch (error) {
    $("inv-status").textContent = error.message;
  }
}
$("inv-buy").onsubmit = event => {
  event.preventDefault();
  const item = $("inv-buy-item").value.trim();
  const gold = Math.max(0, Math.round(Number($("inv-buy-gold").value) || 0));
  if (!item) { $("inv-buy-item").focus(); return; }
  $("inv-buy-item").value = $("inv-buy-gold").value = "";
  inventoryAsk("💰 buys " + item + " for " + gold + " gp");
};
$("inv-gold-form").onsubmit = event => {
  event.preventDefault();
  const gold = Math.round(Number($("inv-gold-amount").value) || 0);
  if (gold < 1) return;
  $("inv-gold-amount").value = "";
  inventoryAsk("💰 gets " + gold + " gp");
};
$("inv-pay").onclick = () => {
  const gold = Math.round(Number($("inv-gold-amount").value) || 0);
  if (gold < 1) { $("inv-gold-amount").focus(); return; }
  $("inv-gold-amount").value = "";
  inventoryAsk("💰 pays " + gold + " gp");
};
// ── Side quests between game nights (Sheet tab) ──
// One short solo quest a week for the character on this phone, played
// against the hosted server (backend.sideQuest; none locally): three scenes,
// a choice after the first two. The finished quest goes to the table as one
// story line (sideQuestLine) whose 🎁 part the host's phone puts on the
// sheet, like any 💰 or 🎒 line. Read again at most once a minute.
const sideQuest = { key: "", data: null, at: 0, busy: false, posting: false };
const sideQuestKey = () => room + ":" + $("character").value;
const sideQuestShown = () => {
  const index = myIndex();
  return Boolean(backend.sideQuest) && index !== null && Boolean(state?.party?.[index]) && !ended && !boardMode;
};
async function loadSideQuest() {
  if (!sideQuestShown() || sideQuest.busy) return;
  const key = sideQuestKey();
  if (sideQuest.key === key && Date.now() - sideQuest.at < 60000) return;
  sideQuest.key = key;
  sideQuest.at = Date.now();
  try {
    const index = myIndex();
    sideQuest.data = { ...await backend.sideQuest(room, index, "get"), character: index };
  } catch {
    sideQuest.data = null; // also while Claude is off on the server: no card
  }
  drawSideQuest();
}
function drawSideQuest() {
  const data = sideQuest.key === sideQuestKey() ? sideQuest.data : null;
  $("sidequest").hidden = !sideQuestShown() || !data;
  if ($("sidequest").hidden) return;
  const who = String(partyName(myIndex()) ?? "").replace(/^The /, "");
  const quest = data.quest;
  const steps = Array.isArray(quest?.steps) ? quest.steps : [];
  const outcome = quest?.outcome ?? null;
  const playing = Boolean(quest?.mine && !outcome && steps.length);
  $("sq-title").textContent = "📜 " + (quest?.title || "This week's side quest");
  $("sq-intro").hidden = steps.length > 0;
  $("sq-intro").textContent = "A short solo adventure for " + who + " between game nights: three scenes, two choices, and whatever " + who + " brings back goes on the sheet.";
  const ending = outcome ? [element("p", "sq-ending", [outcome.ending, outcome.lead ? "Lead: " + outcome.lead : ""].filter(Boolean).join(" "))] : [];
  const found = outcome && (outcome.gold > 0 || outcome.item) ? [element("p", "fineprint", "🎁 " + [outcome.gold > 0 ? outcome.gold + " gp" : "", outcome.item].filter(Boolean).join(" and "))] : [];
  $("sq-steps").replaceChildren(...steps.flatMap(step => [element("p", "sq-scene", step.scene), ...(step.picked ? [element("p", "sq-picked", "➜ " + step.picked)] : [])]), ...ending, ...found);
  const choices = playing ? (steps.at(-1)?.choices ?? []) : [];
  $("sq-choices").replaceChildren(...choices.map(choice => {
    const button = element("button", "ghost", choice);
    button.type = "button";
    button.disabled = sideQuest.busy;
    button.onclick = () => sideQuestStep("choose", choice);
    return button;
  }));
  $("sq-own").hidden = !playing;
  $("sq-start").hidden = Boolean(quest && (steps.length || !quest.mine));
  $("sq-start").disabled = sideQuest.busy;
  $("sq-post").hidden = !(outcome && quest.mine && !quest.posted && backend.postAction);
  $("sq-post").disabled = sideQuest.posting;
  const next = new Date(Number(data.next)).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  $("sq-next").textContent = quest && !quest.mine && !outcome ? "Someone else at the table is playing " + who + "'s side quest this week."
    : outcome ? "The next one opens " + next + "." : "";
}
// The journal, short, so the quest fits the campaign.
const sideQuestJournal = () => journal ? journalLines(journal, 600) : "";
async function sideQuestStep(step, choice = "") {
  const index = myIndex();
  if (sideQuest.busy || index === null) return;
  sideQuest.busy = true;
  $("sq-status").textContent = step === "start" ? "Writing " + String(partyName(index) ?? "").replace(/^The /, "") + "'s side quest…" : "Seeing what happens…";
  drawSideQuest();
  try {
    const data = await backend.sideQuest(room, index, step, choice, sideQuestJournal());
    sideQuest.data = { ...data, character: index };
    sideQuest.key = room + ":" + index;
    sideQuest.at = Date.now();
    $("sq-status").textContent = "";
    $("sq-own-text").value = "";
  } catch (error) {
    $("sq-status").textContent = error.message;
  }
  sideQuest.busy = false;
  drawSideQuest();
  if (sideQuest.data?.quest?.outcome && sideQuest.data.quest.mine && !sideQuest.data.quest.posted) postSideQuest();
}
// Once per quest, whichever of the player's devices gets there first: the
// server hands out one claim ("post"), and only the winner posts the line,
// as the character who went on the quest (captured when it was read). A
// failed post gives the claim back ("unpost") so the button can try again.
async function postSideQuest() {
  const data = sideQuest.data;
  const index = data?.character;
  if (sideQuest.posting || !data?.quest?.outcome || !data.quest.mine || data.quest.posted || !Number.isInteger(index) || !backend.postAction) return;
  sideQuest.posting = true;
  drawSideQuest();
  let claimed = false;
  let posted = false;
  try {
    const claim = await backend.sideQuest(room, index, "post");
    if (sideQuest.data === data) sideQuest.data = { ...claim, character: index };
    if (claim.won) {
      claimed = true;
      await backend.postAction(room, index, sideQuestLine(data.quest.title, data.quest.outcome));
      posted = true;
      const found = data.quest.outcome.gold > 0 || data.quest.outcome.item;
      $("sq-status").textContent = "Added to the table." + (found && !isHost ? " The DM's phone puts what you found on your sheet." : "");
      await sync();
    }
  } catch (error) {
    if (claimed && !posted) {
      const back = await backend.sideQuest(room, index, "unpost").catch(() => null);
      if (back && sideQuest.data?.character === index) sideQuest.data = { ...back, character: index };
    }
    $("sq-status").textContent = "Couldn't add it to the table: " + error.message;
  }
  sideQuest.posting = false;
  drawSideQuest();
}
$("sq-start").onclick = () => sideQuestStep("start");
$("sq-post").onclick = () => postSideQuest();
$("sq-own").onsubmit = event => {
  event.preventDefault();
  const choice = $("sq-own-text").value.trim();
  if (!choice) { $("sq-own-text").focus(); return; }
  sideQuestStep("choose", choice);
};
// The host's phone applies players' inventory requests to the sheets, once
// each, in order (requests already there when it opened are history).
let inventorySeen = null;
let inventoryBusy = false;
async function applyInventoryRequests(fresh) {
  if (!isHost || boardMode || ended || inventoryBusy || !Array.isArray(fresh.actions) || !backend.saveParty) return;
  const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
  const key = "dnd-inventory-seen:" + room;
  if (inventorySeen === null) inventorySeen = Number(storage.get(key) ?? newest);
  inventoryBusy = true;
  // The room read keeps only the latest actions: after time away (its oldest
  // is newer than what was handled here), read the whole session instead.
  let actions = fresh.actions;
  const oldest = Math.min(...actions.map(action => Number(action.id) || Infinity));
  // A tavern game's gold is checked against the whole session too, so a
  // second last call for the same game can't pay twice.
  const wagers = actions.some(action => Number(action.id) > inventorySeen && ["wager", "camp"].includes(inventoryRequest(action.text)?.kind));
  if (((actions.length >= 40 && oldest > inventorySeen + 1) || (wagers && actions.length >= 40)) && backend.sessionLog) {
    actions = (await backend.sessionLog(room).catch(() => null))?.actions ?? actions;
  }
  const pending = actions.filter(action => Number(action.id) > inventorySeen && inventoryRequest(action.text)).sort((a, b) => Number(a.id) - Number(b.id));
  if (!pending.length) { inventorySeen = Math.max(inventorySeen, newest); storage.set(key, String(inventorySeen)); inventoryBusy = false; return; }
  // Gold for the stronghold goes into the saved chest: wait until this phone
  // has read the journal.
  if (!journalLoaded && pending.some(action => inventoryRequest(action.text)?.kind === "stronghold")) { inventoryBusy = false; loadJournal(); return; }
  let party = fresh.party.map(({ name, role, moves }) => ({ name, role, moves }));
  const notes = [];
  const gifts = [];
  let changed = false;
  for (const action of pending) {
    // Each request's id goes on the requester's sheet with the change, so
    // another of the host's devices (or this one after a reload) skips it.
    let request = inventoryRequest(action.text);
    // A repeated gold line for a tavern game already paid: record it, change nothing.
    const repeat = wagerRepeat(actions, action);
    if (repeat) request = { ...request, gold: 0 };
    // Past the two evenings of a camp: record it, change nothing.
    const extra = request.kind === "camp" && campExtra(actions, action);
    if (extra) request = { kind: "camp", act: "shop", items: [] };
    if (request.kind === "stronghold" && !cleanStronghold(journal?.stronghold)) {
      notes.push("⚠️ " + String(action.name).replace(/^The /, "") + ": there's no stronghold to give gold to.");
      request = { kind: "stronghold", gold: 0 };
    }
    const result = applyInventory(party, action.name, request, Number(action.id));
    if (result.skipped) continue;
    if (result.party) { party = result.party; changed = true; }
    // A refused gift (not enough gold, a full sheet) still records its id on
    // the sheet, but nothing left the sheet, so nothing goes in the chest.
    if (result.party && !result.refused && request.kind === "stronghold" && request.gold > 0) gifts.push({ id: Number(action.id), gold: request.gold });
    if (result.note && !repeat) notes.push((result.refused ? "⚠️ " : "") + result.note);
  }
  try {
    // The chest first: it records each gift's id, so if the sheets then fail
    // to save, the retry takes the gold off the sheet without counting it twice.
    if (gifts.length) {
      const next = cleanJournal({ ...journal, stronghold: addToChest(journal.stronghold, gifts) });
      await backend.saveJournal(room, next);
      journal = next;
      drawJournal();
    }
    if (changed) await backend.saveParty(room, party);
    inventorySeen = Math.max(inventorySeen, ...pending.map(action => Number(action.id)));
    storage.set(key, String(inventorySeen));
    if (!$("ai-dm").hidden) for (const note of notes) aiDmLog("🎒 " + note);
    else if (notes.length) $("notice").textContent = notes.join(" ");
  } catch (error) {
    $("notice").textContent = "Couldn't update the sheets: " + error.message;
  } finally {
    inventoryBusy = false;
  }
}

// ── Picture handouts (DM): an image link posted as an update
// ("🖼️ caption" and the link), shown on every phone and the TV board. ──
$("handout-form").onsubmit = async event => {
  event.preventDefault();
  const url = $("handout-url").value.trim();
  if (!/^https:\/\/\S+$/.test(url)) { $("handout-status").textContent = "Use an image link that starts with https://."; return; }
  const button = event.submitter;
  button.disabled = true;
  try {
    await backend.postScene(room, "🖼️ " + $("handout-caption").value.trim().replace(/\s+/g, " ") + "\n" + url);
    $("handout-url").value = $("handout-caption").value = "";
    $("handout-status").textContent = "Showing on every phone and the TV board.";
    sync();
  } catch (error) {
    $("handout-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};

// ── "Previously on…" (host): last time's recap, from the campaign history's
// last chapter, posted as an update. The TV board shows it as a title card
// and reads it aloud like any update (no extra voice clips or AI calls). ──
function openRecap() {
  $("recap").open = true;
  jumpTo("recap");
  if (!$("recap-text").value.trim()) $("recap-write").click();
}
$("recap-write").onclick = async () => {
  $("recap-write").disabled = true;
  $("recap-status").textContent = "Reading the campaign history…";
  try {
    const history = backend.history ? await backend.history(room) ?? "" : "";
    // The journal fresh too, for last night's MVP, the nemesis and open quests.
    journalAt = 0;
    await loadJournal();
    const recap = autoRecap(history, journal, { night: hallNight() });
    if (recap) {
      $("recap-text").value = recap;
      $("recap-status").textContent = "From the history's last chapter, last night's awards and the journal. Edit anything, then show it to the table.";
    } else {
      $("recap-status").textContent = "There's nothing to recap yet (no campaign history, awards or journal). Type what happened last time.";
    }
  } catch (error) {
    $("recap-status").textContent = error.message;
  } finally {
    $("recap-write").disabled = false;
  }
};
$("recap-post").onclick = async () => {
  let text = $("recap-text").value.trim();
  if (!text) { $("recap-status").textContent = "Write the recap first."; return; }
  // Typed by hand: it still shows as a recap on the TV.
  if (!text.startsWith(PREVIOUSLY)) text = PREVIOUSLY + "\n\n" + text;
  $("recap-post").disabled = true;
  try {
    await backend.postScene(room, text.slice(0, 1500));
    $("recap-status").textContent = "Showing on every phone and the TV board.";
    markTonight("previously", true);
    sync();
  } catch (error) {
    $("recap-status").textContent = error.message;
  } finally {
    $("recap-post").disabled = false;
  }
};

// ── Tonight's stats (host): who hit hardest, who rolled hot, from the whole
// session's story lines (the room read keeps only the latest). ──
let lastStats = null;
async function drawStats() {
  $("stats-status").textContent = "Counting…";
  const log = backend.sessionLog ? await backend.sessionLog(room).catch(() => null) : null;
  const actions = log?.actions ?? state?.actions ?? [];
  lastStats = sessionStats(actions, (state?.party ?? []).map(member => member.name));
  const oracle = oracleAward(callTally(roundCalls(state, actions, partyNames())));
  if (oracle) lastStats.awards.push(oracle);
  const short = name => String(name).replace(/^The /, "");
  const awards = document.createElement("ul");
  awards.className = "stats-awards";
  awards.append(...lastStats.awards.map(award => element("li", "", award.text)));
  const table = document.createElement("table");
  const head = document.createElement("tr");
  for (const label of ["", "Dealt", "Taken", "Crits", "d20s", "Avg", "20s", "1s"]) head.append(element("th", "", label));
  table.append(head, ...lastStats.rows.map(row => {
    const line = document.createElement("tr");
    line.append(element("td", "", short(row.name)));
    for (const value of [row.dealt, row.taken, row.crits, row.rolls, row.average ?? "—", row.nat20, row.nat1]) line.append(element("td", "", String(value)));
    return line;
  }));
  // 🏅 Tonight's feats (the ones the TV unlocks live), under the awards.
  const earned = earnedFeats(actions, (state?.party ?? []).map(member => member.name));
  const feats = document.createElement("ul");
  feats.className = "stats-feats";
  feats.setAttribute("aria-label", "Tonight's feats");
  feats.append(...earned.map(feat => {
    const line = element("li", "", featLine(feat) + " (" + feat.why.toLowerCase() + ")");
    // Dot's medallion before the line, decorative: the line names the feat.
    const medal = new Image();
    medal.className = "stats-medal";
    medal.alt = "";
    medal.setAttribute("aria-hidden", "true");
    medal.decoding = "async";
    medal.onerror = () => medal.remove();
    medal.src = "art/feats/" + encodeURIComponent(feat.id) + ".svg";
    if (FEAT_ART.has(feat.id)) line.prepend(medal);
    return line;
  }));
  $("stats-body").replaceChildren(...(lastStats.awards.length ? [awards] : []), ...(earned.length ? [feats] : []), table);
  $("stats-post").disabled = !lastStats.awards.length;
  $("stats-status").textContent = log ? "" : "From the latest updates only (the full session couldn't be read).";
}
$("stats").ontoggle = () => { if ($("stats").open) drawStats(); };
$("stats-refresh").onclick = () => drawStats();
$("stats-post").onclick = async () => {
  if (!lastStats?.awards.length) return;
  $("stats-post").disabled = true;
  try {
    await backend.postScene(room, "🏆 Tonight's awards\n" + lastStats.awards.map(award => award.text).join("\n"));
    $("stats-status").textContent = "The awards are playing on the TV board, one at a time.";
    sync();
    await addToHall(lastStats);
  } catch (error) {
    $("stats-status").textContent = error.message;
  } finally {
    $("stats-post").disabled = false;
  }
};

// ── Hall of Heroes: posting tonight's awards adds the night to each hero's
// lifetime tally in the journal (once a night: posting again swaps the
// night's numbers), and a badge earned plays on the TV. ──
const hallNight = (date = new Date()) => room + ":" + date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
async function addToHall(stats) {
  if (!isHost || !backend.saveJournal || !stats?.rows?.length) return;
  // Read the journal fresh first, so a quest the AI DM just added isn't lost.
  journalAt = 0;
  await loadJournal();
  if (!journalLoaded || journal === null) return;
  const { hall, earned } = inductHall(journal.hall, stats.rows, stats.awards, hallNight(), room);
  if (!hall) return;
  await saveJournal({ ...journal, hall });
  if (earned.length) $("stats-status").textContent += " New in the Hall of Heroes: " + earned.map(({ name, badge }) => name.replace(/^The /, "") + " (" + badge.icon + " " + badge.name + ")").join(", ") + ".";
}
let boardHallSeen = null;
function drawBoardHall() {
  const keys = hallBadgeKeys(journal?.hall);
  if (boardHallSeen === null || ended) { boardHallSeen = new Set(keys); return; }
  for (const key of keys) {
    if (boardHallSeen.has(key)) continue;
    boardHallSeen.add(key);
    const [name, id] = key.split("|");
    const badge = hallBadgeById(id);
    if (badge) boardFlash("🏛️ Hall of Heroes · " + name.replace(/^The /, "") + " earns " + badge.icon + " " + badge.name, "gold");
  }
}
function drawHall() {
  const lines = hallLines(journal?.hall);
  $("journal-hall-box").hidden = !lines.length;
  $("journal-hall").replaceChildren(...lines.map(line => {
    const item = element("li", "journal-hall-row");
    item.append(element("strong", "", line.name), element("span", "fineprint", " · " + line.text));
    const badges = element("div", "journal-hall-badges");
    badges.append(...(line.badges.length ? line.badges.map(badge => {
      const chip = element("span", "hall-badge", badge.icon + " " + badge.name);
      chip.title = badge.why;
      return chip;
    }) : [element("span", "fineprint", "No badges yet")]));
    item.append(badges);
    return item;
  }));
}

// ── Tonight's chapter: Claude writes up the session; the host edits it and
// adds it to the campaign history (not from a practice table). ──
function drawChapter() {
  $("chapter").hidden = !isHost || !state?.ai || ended || !backend.dmAsk || !backend.saveHistory;
}
const chapterText = (chapter, date = new Date()) => ["## " + date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) + (chapter.title ? " — " + chapter.title : ""),
  chapter.summary,
  ...(chapter.threads.length ? ["Open threads:\n" + chapter.threads.map(item => "- " + item).join("\n")] : []),
  ...(chapter.people.length ? ["People and places:\n" + chapter.people.map(item => "- " + item).join("\n")] : [])].join("\n\n");
$("chapter-go").onclick = async () => {
  $("chapter-go").disabled = true;
  $("chapter-status").textContent = "Claude is writing tonight's chapter (up to a minute)…";
  try {
    const chapter = await backend.dmAsk(room, "chapter", $("chapter-note").value.trim(), "");
    $("chapter-text").value = chapterText(chapter);
    $("chapter-text").hidden = $("chapter-copy").hidden = false;
    $("chapter-add").hidden = isPractice();
    $("chapter-status").textContent = isPractice()
      ? (isNewGame() ? "This is a new game, so it stays out of the campaign history." : "This is a practice table, so it can't go into the campaign history.") + " Copy it if you want to keep it."
      : "Read it over and fix anything Claude got wrong, then add it.";
  } catch (error) {
    $("chapter-status").textContent = error.message;
  } finally {
    $("chapter-go").disabled = false;
  }
};
$("chapter-copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("chapter-text").value);
    $("chapter-status").textContent = "Copied.";
  } catch {
    $("chapter-text").select();
    $("chapter-status").textContent = "Select the text and copy it.";
  }
};
$("chapter-add").onclick = async () => {
  const text = $("chapter-text").value.trim();
  if (!text || isPractice()) return;
  $("chapter-add").disabled = true;
  try {
    // The saved history, not just what this phone has loaded, so nothing is lost.
    const current = historyLoaded ? $("history-text").value : await backend.history(room) ?? "";
    const next = [current.trim(), text].filter(Boolean).join("\n\n");
    const chars = await backend.saveHistory(room, next);
    $("history-text").value = next;
    historyLoaded = true;
    countHistory();
    $("history-size").textContent = "· " + describeSize(chars);
    $("chapter-status").textContent = "Added to the campaign history. Claude reads it from the next question.";
    $("chapter-add").hidden = true;
  } catch (error) {
    $("chapter-status").textContent = error.message;
  } finally {
    $("chapter-add").disabled = false;
  }
};

// ── The story: DM updates plus what players say their characters do ──
// ── The story: current scene, "since then", and earlier updates. The DM can
// edit or delete any of it in place; players can edit their own actions. ──
let storyEditing = null;
// The update this phone shows as its scene: the newest one meant for its
// character (a split party gets "🔒 To: …" updates); the DM sees the newest.
function myScene() {
  if (!state?.scenes?.length) return null;
  if (isHost || boardMode) return state.scenes.at(-1);
  return sceneFor(state.scenes, partyName(Number($("character").value)) ?? "") ?? null;
}
const sceneText = scene => {
  const audience = sceneAudience(scene?.text);
  return audience ? "🔒 To " + audience.names.map(name => name.replace(/^The /, "")).join(", ") + ": " + audience.body : pauseShown(scene?.text);
};
function renderStory(force = false) {
  drawSceneTo();
  drawRollAsks();
  drawRollAskTool();
  drawFightLog();
  if (storyEditing && !force) return;
  for (const form of $("scene-current").querySelectorAll(".story-editor")) form.remove();
  $("scene-current").classList.remove("is-editing");
  $("scene").hidden = false;
  $("scene").textContent = sceneText(myScene()) || "Waiting for an update.";
  // A picture handout: its caption as the text, the picture under it.
  const picture = handout(sceneText(myScene()));
  if (picture) $("scene").textContent = "🖼️ " + (picture.caption || "A handout from the DM");
  const chapterNow = parseChapter(myScene()?.text);
  if (chapterNow) $("scene").textContent = "🎬 " + chapterNow.title + (chapterNow.line ? "\n" + chapterNow.line : "");
  const placeNow = chapterNow ? chapterPlace(chapterNow, cleanPlaces(journal?.places)) : null;
  $("scene-place").hidden = !placeNow;
  $("scene-place").textContent = placeNow ? placeReminder(placeNow) : "";
  drawSceneChapterAtlas(chapterNow, placeNow);
  $("scene-picture").hidden = !picture;
  if (picture && $("scene-picture").src !== picture.url) { $("scene-picture").src = picture.url; $("scene-picture").alt = picture.caption || "Handout"; }
  $("edit").hidden = !isHost || ended || !state.scenes.length;
  drawStory();
}
const canEditStory = entry => !ended && (entry.kind === "scene"
  ? isHost
  : Boolean(backend.editAction) && (isHost || entry.mine));
// Long posts in the story lists fold to a preview with "See more"; the
// choice is kept across the table's refreshes.
const STORY_PREVIEW = 280;
const HISTORY_STEP = 10;
let historyPage = HISTORY_STEP; // how many Earlier updates are listed
const openStory = new Set(); // "<kind>:<id>" shown in full
function storyItem(entry) {
  const item = document.createElement("li");
  const key = entry.kind + ":" + entry.id;
  item.dataset.story = key;
  if (entry.kind === "action") item.className = "player-action";
  // A chapter post is a divider in everyone's story.
  const chapter = entry.kind === "scene" ? parseChapter(entry.text) : null;
  if (chapter) {
    item.className = "story-chapter";
    item.dataset.chapter = JSON.stringify({ title: chapter.title, line: chapter.line });
    const plate = element("div", "chapter-plate");
    plate.setAttribute("aria-hidden", "true");
    item.append(plate, element("p", "chapter-folio", "A new chapter"), element("p", "story-chapter-title", chapter.title));
    if (chapter.line) item.append(element("p", "story-chapter-line", chapter.line));
    const place = chapterPlace(chapter, cleanPlaces(journal?.places));
    const where = element("p", "story-chapter-place", place ? placeReminder(place) : "");
    where.hidden = !place;
    const jump = element("button", "chapter-map-link", "Find on world map");
    jump.type = "button";
    item.append(where, jump);
    paintChapterPlate(plate, place);
    setChapterMapLink(jump, place);
    if (canEditStory(entry)) {
      const button = element("button", "edit-btn", "✎");
      button.type = "button";
      button.setAttribute("aria-label", "Edit or delete this");
      button.onclick = () => openStoryEditor(item, entry);
      item.append(button);
    }
    return item;
  }
  const text = document.createElement("span");
  text.className = "story-text";
  const full = entry.kind === "action" ? entry.name + ": " + entry.text : entry.text;
  const body = document.createElement("div");
  body.className = "story-body";
  body.append(text);
  item.append(body);
  if (full.length > STORY_PREVIEW + 40) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "link see-more";
    const show = () => {
      const open = openStory.has(key);
      const cut = full.slice(0, STORY_PREVIEW);
      text.textContent = open ? full : cut.slice(0, cut.lastIndexOf(" ") > 200 ? cut.lastIndexOf(" ") : STORY_PREVIEW) + "…";
      more.textContent = open ? "See less" : "See more";
      more.setAttribute("aria-expanded", String(open));
    };
    more.onclick = () => { if (openStory.has(key)) openStory.delete(key); else openStory.add(key); show(); };
    show();
    body.append(more);
  } else {
    text.textContent = full;
  }
  if (canEditStory(entry)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "edit-btn";
    button.textContent = "✎";
    button.setAttribute("aria-label", "Edit or delete this");
    button.onclick = () => openStoryEditor(item, entry);
    item.append(button);
  }
  return item;
}
function friendlyStoryError(error) {
  return /could not find the function/i.test(error.message)
    ? "Editing actions needs a one-time database update: run supabase/migrations/0005_dnd_story_edits.sql in the Supabase SQL editor."
    : error.message;
}
function openStoryEditor(container, entry) {
  if (storyEditing) {
    // Switching from another editor: close it, then find this entry again in
    // the redrawn list.
    storyEditing = null;
    renderStory(true);
    if (!container.isConnected) container = document.querySelector('[data-story="' + entry.kind + ":" + entry.id + '"]');
  }
  if (!container?.isConnected) return;
  storyEditing = entry;
  for (const child of container.children) child.hidden = true;
  container.classList.add("is-editing");
  const form = document.createElement("form");
  form.className = "story-editor";
  const area = document.createElement("textarea");
  area.value = entry.text;
  area.rows = entry.kind === "scene" ? 4 : 2;
  area.maxLength = entry.kind === "scene" ? 1500 : ACTION_MAX;
  area.setAttribute("aria-label", entry.kind === "scene" ? "Edit this update" : "Edit " + entry.name + "'s action");
  const row = document.createElement("div");
  row.className = "action-row";
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "cta";
  save.textContent = "Save";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "quiet";
  cancel.textContent = "Cancel";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "danger-soft";
  remove.textContent = "Delete";
  row.append(save, cancel, remove);
  const status = document.createElement("p");
  status.className = "fineprint";
  if (entry.kind === "action") {
    const who = document.createElement("p");
    who.className = "eyebrow";
    who.textContent = entry.name.toUpperCase();
    form.append(who);
  }
  form.append(area, row, status);
  container.append(form);
  area.focus();
  const busy = value => { for (const button of [save, cancel, remove]) button.disabled = value; };
  const finish = async () => {
    storyEditing = null;
    await sync();
    renderStory(true);
  };
  cancel.onclick = () => { storyEditing = null; renderStory(true); };
  form.onsubmit = async event => {
    event.preventDefault();
    const text = area.value.trim();
    if (!text) { status.textContent = "Write something, or tap Delete."; return; }
    busy(true);
    status.textContent = "Saving…";
    try {
      if (entry.kind === "scene") await backend.postScene(room, text, entry.id);
      else await backend.editAction(room, entry.id, text);
      await finish();
    } catch (error) {
      status.textContent = friendlyStoryError(error);
      busy(false);
    }
  };
  remove.onclick = async () => {
    if (!confirmTap(remove, entry.kind === "scene" ? "Tap again to delete for everyone" : "Tap again to delete " + entry.name + "'s action")) return;
    busy(true);
    status.textContent = "Deleting…";
    try {
      if (entry.kind === "scene") await backend.deleteScene(room, entry.id);
      else await backend.deleteAction(room, entry.id);
      await finish();
    } catch (error) {
      status.textContent = friendlyStoryError(error);
      busy(false);
    }
  };
}

function drawStory() {
  if (!boardMode) drawPicture();
  const latest = myScene();
  // Inspiration ballots are secret: the TV shows how many are in, not who.
  // Plot twists are secret too: only the AI DM (or a human DM's phone) reads them.
  const actions = (state.actions ?? []).filter(action => !parseBallot(action.text) && !isTwistPost(action.text) && !isRoundCall(action.text)).map(action => ({ ...action, text: campShown(inspireShown(tavernShown(action.text))), kind: "action" }));
  // DM only: posts that came in while the latest update was being written.
  const over = isHost ? readJson(writtenOverKey(), null) : null;
  const previous = state.scenes[state.scenes.indexOf(latest) - 1];
  const heldOver = action => Boolean(over) && (previous?.id ?? null) === over.previous && latest
    && action.created < latest.created && (!previous || action.created >= previous.created)
    && Number(action.id) > Number(over.after);
  const since = actions.filter(action => !latest || action.created >= latest.created || heldOver(action));
  $("since-actions").replaceChildren(...[...since].reverse().map(action => {
    const item = storyItem(action);
    if (heldOver(action)) {
      item.classList.add("is-held-over");
      const tag = document.createElement("small");
      tag.className = "held-over-tag";
      tag.textContent = "posted while you were writing";
      item.querySelector(".story-text").after(tag);
    }
    return item;
  }));
  $("since-wrap").hidden = !since.length;
  const earlier = [
    ...state.scenes.filter(scene => scene !== latest).map(scene => ({ kind: "scene", id: scene.id, at: scene.created, text: pauseShown(scene.text) })),
    ...actions.filter(action => latest && action.created < latest.created && !heldOver(action)).map(action => ({ ...action, at: action.created }))
  ].sort((a, b) => b.at - a.at);
  // Always show at least the last three things that happened: when the DM
  // has just posted, "since then" is empty or short, so the posts just
  // before it stay in view instead of hiding under Earlier updates.
  const shown = Math.max(0, 3 - since.length);
  $("recent-earlier").replaceChildren(...earlier.slice(0, shown).map(storyItem));
  $("recent-wrap").hidden = !shown || !earlier.length;
  // Earlier updates come in pages, newest first, so a long session isn't
  // one endless list.
  const older = earlier.slice(shown);
  const page = older.slice(0, historyPage);
  const rest = older.length - page.length;
  const items = page.map(storyItem);
  if (rest > 0) {
    const item = document.createElement("li");
    item.className = "history-more";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ghost";
    button.textContent = "Show " + Math.min(rest, HISTORY_STEP) + " more (" + rest + " earlier)";
    button.onclick = () => { historyPage += HISTORY_STEP; renderStory(true); };
    item.append(button);
    items.push(item);
  }
  $("history").replaceChildren(...items);
  $("history").closest("details").hidden = earlier.length <= shown;
}

// The fight as it's told, on the Combat tab: the DM's latest narration in
// full, then what everyone did, newest first. Same secrets kept as the story.
const FIGHT_LOG = 6;
let fightLogShown = FIGHT_LOG;
function drawFightLog() {
  const box = $("fight-log");
  box.hidden = !state?.combat;
  if (box.hidden) { fightLogShown = FIGHT_LOG; return; }
  const latest = myScene();
  const me = partyName(Number($("character").value)) ?? "";
  setText("fight-log-scene", latest ? sceneText(latest) : "Waiting for the DM.");
  const lines = [
    ...(state.scenes ?? []).filter(scene => scene !== latest && (isHost || sceneIsFor(scene, me)))
      .map(scene => ({ at: scene.created, id: scene.id, scene: true, text: sceneText(scene) })),
    ...(state.actions ?? []).filter(action => !parseBallot(action.text) && !isTwistPost(action.text) && !isRoundCall(action.text))
      .map(action => ({ at: action.created, id: action.id, text: action.name.replace(/^The /, "") + ": " + fightLogText(campShown(inspireShown(tavernShown(action.text)))) }))
  ].sort((a, b) => b.at - a.at || Number(b.id) - Number(a.id));
  renderInto($("fight-log-list"), lines.slice(0, fightLogShown).map(line => element("li", line.scene ? "is-scene" : "", (line.scene ? "🎭 " : "") + line.text)));
  $("fight-log-more").hidden = lines.length <= fightLogShown;
}
$("fight-log-more").onclick = () => { fightLogShown += 12; drawFightLog(); };

// Host view: one input per character, for players without a phone out.
// ── Roll requests: the DM asks, the player's phone answers in one tap ──
const ASKS_DISMISSED = () => "dnd-roll-asks-dismissed:" + room;
function pendingRollAsks(index) {
  const name = state?.party?.[index]?.name;
  const actions = (state?.actions ?? []).filter(action => action.name === name);
  const dismissed = new Set(readJson(ASKS_DISMISSED(), []));
  // An attack ask can take several rolls (Roan's Q, then the shadow's copy):
  // it stays until the player taps Done. A check or save is one roll.
  // Each answer closes one request: the oldest open one with that label, so
  // two Perception asks at DC 12 need two rolls.
  const asks = actions.map(action => ({ action, ask: parseRollAsk(action.text), answered: 0 })).filter(({ ask }) => ask);
  const ordered = [...actions].sort((a, b) => Number(a.id) - Number(b.id));
  for (const answer of ordered) {
    if (parseRollAsk(answer.text) || !String(answer.text).startsWith("🎲 ")) continue;
    const open = asks.find(entry => Number(entry.action.id) < Number(answer.id) && answersRollAsk(answer.text, entry.ask)
      && (entry.ask.kind === "attack" || !entry.answered));
    if (open) open.answered += 1;
  }
  return asks.filter(({ ask, action, answered }) => !dismissed.has(action.id) && (ask.kind === "attack" || !answered)).slice(-3);
}
// The host plays the party when Claude is the DM: every open roll request,
// for any character, waits on the AI DM card. One tap picks that character
// and opens the dice tray on the check (its sheet bonus filled in).
function drawAiDmRolls() {
  const box = $("ai-dm-rolls");
  const open = isHost && aiDmEnabled() && state && !ended
    ? (state.party ?? []).flatMap((_, index) => pendingRollAsks(index).filter(({ ask }) => ask.kind !== "attack").map(entry => ({ ...entry, index })))
    : [];
  box.hidden = !open.length;
  if (open.length && currentTab !== "scene" && currentTab !== "combat") $("tab-scene").classList.add("has-news");
  // The request's text is in the key, so an edited request ("Perception DC 13"
  // corrected to "Investigation DC 14") redraws its button.
  const key = open.map(({ action }) => action.id + ":" + action.text).join("\u0001");
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.replaceChildren(...(open.length ? [element("p", "eyebrow gold", "WAITING FOR ROLLS")] : []), ...open.map(({ action, ask, index }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.textContent = "🎲 " + partyName(index).replace(/^The /, "") + ": " + rollAskLabel(ask);
    button.onclick = () => {
      $("character").value = String(index);
      $("character").dispatchEvent(new Event("change"));
      drawChips();
      if (state?.combat) showTab("combat"); else showTab("scene");
      drawRollAsks();
      document.querySelector('#roll-asks .roll-ask[data-ask="' + action.id + '"] .roll-ask-buttons button')?.click();
    };
    return button;
  }));
}
$("ask-know").onclick = () => {
  if (claudeAsking) return;
  const name = partyName(Number($("character").value))?.replace(/^The /, "") ?? "my character";
  // Within the 300-character question limit. Updates marked "🔒 To:" someone else are ones they missed.
  $("question-text").value = ("What does " + name + " know? Sum up what they saw, heard and learned, counting only updates they heard (not ones marked 🔒 To: others), then what they missed.").slice(0, 300);
  $("question-form").requestSubmit();
};
// Every roll the DM is still waiting on. Outside a fight an old request the
// story moved past stops counting after half an hour.
function rollsOwed() {
  if (!state?.party || ended) return [];
  return state.party.flatMap((member, index) => pendingRollAsks(index)
    .filter(({ action, answered }) => !answered && (state.combat || Date.now() - Number(action.created) < 30 * 60000))
    .map(({ action, ask }) => ({ index, who: member.name.replace(/^The /, ""), what: rollAskLabel(ask), at: Number(action.created) || 0 })));
}
// The bar above the tabs, on every phone and every tab, the DM's included:
// who the table is waiting on now, and for how long. It stays until they go.
// Whether this fight is on hold ("paused", "left" or ""): see fightHeld.
const heldNow = () => state?.combat ? fightHeld(state) : "";
// A fight everyone just walked away from can be played on from any phone (a
// table with its DM in the room): one tap on that phone, for this turn only.
let playingOn = "";
function turnHeld() {
  return state?.combat ? fightTag(state.combat) + "/" + state.combat.round + "/" + state.combat.turn : "";
}
function onHold() {
  const held = heldNow();
  return Boolean(held) && !(held === "left" && playingOn === turnHeld());
}
const turnSeen = { turn: "", at: 0 };
function drawTurnBar() {
  const bar = $("turn-bar");
  const combat = ended || boardMode ? null : state?.combat;
  const key = combat?.turn ? combat.round + "|" + combat.turn : "";
  if (turnSeen.turn !== key) Object.assign(turnSeen, { turn: key, at: Date.now() });
  const me = myIndex();
  const owed = boardMode ? [] : rollsOwed();
  const mine = owed.filter(entry => entry.index === me);
  const current = combat?.turn ? liveOrder().find(entry => entry.key === combat.turn) : null;
  const myTurn = Boolean(current) && me !== null && current.key === "pc:" + me;
  let text = "", at = 0;
  if (mine.length) { text = "🎲 You owe a roll: " + mine.map(entry => entry.what).join(", "); at = mine[0].at; }
  else if (owed.length) { text = "⏳ Waiting on " + owed.map(entry => entry.who + ": " + entry.what).join(", "); at = Math.min(...owed.map(entry => entry.at)); }
  else if (current) { text = myTurn ? "⚔️ Your turn, " + current.name.replace(/^The /, "") : (current.kind === "enemy" ? "👹 " : "⚔️ ") + current.name.replace(/^The /, "") + "'s turn"; at = turnSeen.at; }
  // Claude is the DM but nobody is running the enemies: say so on the DM's
  // phone, one tap away. (Dec 28: the first ten minutes of a fight went by
  // with the autopilot off and every enemy standing still.)
  const held = combat ? heldNow() : "";
  const idle = Boolean(combat) && !held && isHost && aiDmEnabled() && !aiDmAuto() && !mine.length && (!combat.turn || current?.kind === "enemy");
  if (idle) text = (current ? "👹 " + current.name + "'s turn. " : "⚔️ The fight is on. ") + "Tap to let the AI DM run the enemies";
  if (held) {
    text = isHost ? "▶️ Fight paused. Tap when you're ready to go on" : "⏸️ Fight paused" + (current ? ". " + (myTurn ? "You're" : current.name.replace(/^The /, "") + " is") + " up first" : "");
  }
  bar.dataset.idle = idle ? "1" : "";
  bar.dataset.held = held && isHost ? "1" : "";
  bar.hidden = !text;
  document.body.classList.toggle("has-turn-bar", Boolean(text));
  if (!text) return;
  bar.classList.toggle("is-mine", held ? isHost : idle || Boolean(mine.length) || (!owed.length && myTurn));
  setText("turn-bar-text", text);
  const minutes = Math.floor((Date.now() - at) / 60000);
  setText("turn-bar-time", !held && minutes >= 1 && minutes < 60 ? minutes + " min" : "");
}
$("turn-bar").onclick = () => {
  // Paused: to the card that starts it again, so a stray tap can't.
  if (state?.combat && heldNow()) { showTab("combat"); scrollToCard($("combat-head")); return; }
  if ($("turn-bar").dataset.idle) {
    $("ai-dm-auto").checked = true;
    $("ai-dm-auto").onchange();
    drawTurnBar();
    return;
  }
  const owes = rollsOwed().some(entry => entry.index === myIndex());
  showTab(state?.combat ? "combat" : "scene");
  scrollToCard(owes ? $("roll-asks") : $(state?.combat ? "combat-head" : "since-wrap"));
};
setInterval(() => { if (!document.hidden && !$("turn-bar").hidden) drawTurnBar(); }, 15000);
// Who still owes the DM a roll, for everyone in the fight to see: a player
// who missed the request gets a nudge from the table.
function drawWaitingOn() {
  const owed = !state?.combat ? [] : rollsOwed().map(({ who, what }) => who + " (" + what + ")");
  $("combat-waiting").hidden = !owed.length;
  setText("combat-waiting", owed.length ? "⏳ Waiting on a roll: " + owed.join(", ") : "");
}
let askAlertsSeen = null;
function drawRollAsks() {
  drawAiDmRolls();
  drawWaitingOn();
  const box = $("roll-asks");
  const me = Number($("character").value);
  const pending = !playsHere() || ended || !state ? [] : pendingRollAsks(me);
  // A request this phone hasn't seen yet chimes (not the ones already open when it loaded).
  const ids = pending.map(({ action }) => String(action.id));
  if (askAlertsSeen && ids.some(id => !askAlertsSeen.has(id))) alertMe("roll", pending.filter(({ action }) => !askAlertsSeen.has(String(action.id))).map(({ ask }) => rollAskLabel(ask)).join(" · "));
  // Opened (or reopened) with a roll already waiting: the banner, without a sound.
  const owed = pending.filter(({ answered }) => !answered);
  if (!askAlertsSeen && owed.length) showCall("roll", owed.map(({ ask }) => rollAskLabel(ask)).join(" · "));
  if (state) askAlertsSeen = new Set([...(askAlertsSeen ?? []), ...ids]);
  box.hidden = !pending.length;
  if (!pending.length) { box.replaceChildren(); box.renderedHtml = ""; return; }
  const sheet = sheets[partyName(me)];
  const cards = pending.map(({ action, ask, answered }) => {
    const item = document.createElement("div");
    item.className = "roll-ask";
    item.dataset.ask = String(action.id); // a repeated ask is a new card, with its own buttons
    item.append(element("p", "eyebrow gold", "THE DM ASKS FOR A ROLL"),
      element("p", "roll-ask-what", rollAskLabel(ask) + (ask.note ? " — " + ask.note : "")));
    const buttons = document.createElement("div");
    buttons.className = "roll-ask-buttons";
    const go = (label, expression, mode = "normal") => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cta";
      button.textContent = "🎲 " + label + " · " + expression + (mode !== "normal" ? " (" + mode + ")" : "");
      button.onclick = () => {
        openDice(expression, rollAskLabel(ask) + (ask.kind === "attack" ? " · " + label : ""), null, mode);
        dice.ask = ask;
        if (!$("dice-share-wrap").hidden) { $("dice-share").checked = true; $("dice-for").hidden = true; }
        rollNow({ look: true }); // the DM asked, the player tapped: it rolls and goes to the table
      };
      return button;
    };
    if (ask.kind === "attack") {
      const attacks = attacksFor(me).filter(attack => !attack.save && !attack.area && Number.isFinite(Number(attack.hit)));
      for (const attack of attacks.slice(0, 4)) buttons.append(go(attack.name, "d20" + (attack.hit >= 0 ? "+" : "-") + Math.abs(attack.hit)));
      if (!attacks.length) buttons.append(go("Attack roll", "d20"));
    } else {
      const bonus = rollAskBonus(ask, sheet);
      const skill = ask.kind === "skill" ? (sheet?.skills ?? []).find(([name]) => name.toLowerCase() === (ask.skill ?? ask.roll).toLowerCase()) : null;
      buttons.append(go(ask.roll, bonus === null ? "d20" : "d20" + (bonus >= 0 ? "+" : "-") + Math.abs(bonus), skill ? rollModeFrom(skill[2]) : "normal"));
    }
    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "quiet";
    skip.textContent = answered ? "Done (" + answered + " rolled)" : "Not now";
    skip.onclick = () => {
      storage.set(ASKS_DISMISSED(), JSON.stringify([...readJson(ASKS_DISMISSED(), []), action.id].slice(-50)));
      drawRollAsks();
    };
    item.append(buttons, skip);
    return item;
  });
  renderInto(box, cards);
}
// The latest request's answers, side by side: who's rolled, their totals, and
// pass or fail against the DC, so a group save reads at a glance.
const LAST_ASK = () => "dnd-last-ask:" + room;
function drawRollAskResults() {
  const box = $("roll-ask-results");
  const last = readJson(LAST_ASK(), null);
  const text = typeof last?.text === "string" ? last.text : "";
  const results = text ? rollAskResults(state?.actions ?? [], text, last) : [];
  box.hidden = !results.length;
  if (!results.length) { box.replaceChildren(); return; }
  const ask = parseRollAsk(text);
  const done = results.filter(entry => entry.answered).length;
  const passed = results.filter(entry => entry.pass === true).length;
  const head = element("p", "eyebrow", rollAskLabel(ask) + (ask.note ? " — " + ask.note : "") + " · " + done + " of " + results.length + " in"
    + (ask.target && done ? " · " + passed + " ✓ " + (done - passed) + " ✗" : ""));
  const list = document.createElement("ul");
  list.className = "roll-ask-result-list";
  list.append(...results.map(entry => {
    const item = document.createElement("li");
    item.className = entry.answered ? entry.pass === true ? "is-pass" : entry.pass === false ? "is-fail" : "" : "is-waiting";
    item.append(element("strong", "", partyName(entry.character)?.replace(/^The /, "") ?? "?"),
      element("span", "", entry.answered ? (entry.total ?? "?") + (entry.pass === true ? " ✓" : entry.pass === false ? " ✗" : "") : "waiting…"));
    return item;
  }));
  renderInto(box, [head, list]);
}
function drawRollAskTool() {
  const tool = $("roll-ask-tool");
  tool.hidden = !isHost || ended || !backend.postAction || !Array.isArray(state?.actions);
  if (!tool.hidden) drawRollAskResults();
  if (tool.hidden || tool.dataset.ready === String(state.party.length)) return;
  tool.dataset.ready = String(state.party.length);
  // Everyone: the whole party, less anyone sitting out a fight.
  const everyone = document.createElement("button");
  everyone.type = "button";
  everyone.className = "chip quiet";
  everyone.textContent = "Everyone";
  everyone.onclick = () => {
    const boxes = [...$("roll-ask-who").querySelectorAll("input")];
    const wanted = boxes.filter(box => !isSittingOut(state?.combat, Number(box.value)));
    const all = wanted.every(box => box.checked);
    for (const box of boxes) box.checked = !all && wanted.includes(box);
  };
  $("roll-ask-who").replaceChildren(everyone, ...state.party.map(({ name }, index) => {
    const label = document.createElement("label");
    label.className = "check chip";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = String(index);
    label.append(box, " " + name.replace(/^The /, ""));
    return label;
  }));
  const group = (title, names) => {
    const optgroup = document.createElement("optgroup");
    optgroup.label = title;
    optgroup.append(...names.map(name => new Option(name, name)));
    return optgroup;
  };
  const abilities = Object.values(ABILITY_FULL);
  $("roll-ask-roll").replaceChildren(group("Skills", SKILLS.map(([name]) => name)), group("Ability checks", abilities.map(full => full + " check")),
    group("Saving throws", abilities.map(full => full + " save")), group("Attack", ["Attack roll"]));
  $("roll-ask-roll").value = "Perception";
}
$("roll-ask-form").onsubmit = async event => {
  event.preventDefault();
  const who = [...$("roll-ask-who").querySelectorAll("input:checked")].map(box => Number(box.value));
  const roll = $("roll-ask-roll").value;
  const value = Number($("roll-ask-target").value);
  if (!who.length) { $("roll-ask-status").textContent = "Pick who rolls."; return; }
  const text = rollAskText(roll, value ? { kind: roll === "Attack roll" ? "AC" : "DC", value } : null, $("roll-ask-note").value);
  const button = event.submitter;
  button.disabled = true;
  try {
    // This request only: asks posted after the newest line so far, to these characters.
    const after = Math.max(0, ...(state?.actions ?? []).map(action => Number(action.id) || 0));
    for (const index of who) await backend.postAction(room, index, text);
    storage.set(LAST_ASK(), JSON.stringify({ text, after, who })); // its answers gather below the form
    $("roll-ask-status").textContent = "Asked " + who.map(index => partyName(index).replace(/^The /, "")).join(", ") + ": " + roll + (value ? " (" + (roll === "Attack roll" ? "AC " : "DC ") + value + ")" : "") + ".";
    for (const box of $("roll-ask-who").querySelectorAll("input")) box.checked = false;
    $("roll-ask-note").value = "";
    await sync();
  } catch (error) {
    $("roll-ask-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
function drawPartyActions() {
  $("party-actions").hidden = !isHost || !backend.postAction || !Array.isArray(state?.actions);
  if ($("party-actions").hidden) return;
  const typed = [...$("party-action-rows").querySelectorAll("input")].map(input => input.value);
  $("party-action-rows").replaceChildren(...state.party.map(({ name }, index) => {
    const row = document.createElement("form");
    row.className = "action-row party-action";
    const input = document.createElement("input");
    input.maxLength = ACTION_MAX;
    input.autocomplete = "off";
    input.placeholder = name + "…";
    input.setAttribute("aria-label", "What is " + name + " doing?");
    input.value = typed[index] ?? "";
    const button = document.createElement("button");
    button.type = "submit";
    button.className = "secondary";
    button.textContent = "Add";
    row.append(input, button);
    row.onsubmit = async event => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      button.disabled = true;
      try {
        await backend.postAction(room, index, text);
        input.value = "";
        input.placeholder = name + " · added";
        await sync();
      } catch (error) {
        $("notice").textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
    return row;
  }));
}

// The action box stops at ACTION_MAX characters (the table's limit): say so before it does.
function countAction() {
  const box = $("action-text");
  const left = box.maxLength - box.value.length;
  $("action-count").hidden = left > 150;
  $("action-count").textContent = left > 0 ? left + " characters left" : "That's the limit: post this, then add the rest in a second post.";
}
$("action-text").addEventListener("input", countAction);
// "Rolled a 25 to hit" typed in the story box: offer to send it the way the
// Attack card does, so the DM gets a hit-or-miss question instead of a chat line.
function drawTypedRoll() {
  const total = parseTypedToHit($("action-text").value);
  const show = total !== null && playsHere() && Boolean(state?.combat) && Boolean(typedToHit);
  $("action-roll").hidden = !show;
  if (!show) return;
  $("action-roll-text").textContent = "That's an attack roll. Send it as one and the DM will say hit or miss.";
  $("action-roll-send").textContent = "🎯 Send " + total + " to hit";
}
$("action-text").addEventListener("input", drawTypedRoll);
$("action-roll-send").onclick = () => {
  const total = parseTypedToHit($("action-text").value);
  if (total === null || !typedToHit) { drawTypedRoll(); return; }
  const problem = typedToHit(total);
  showTab("combat");
  if (problem) { $("combat-status").textContent = problem; $("attack-target").focus(); return; }
  $("action-text").value = "";
  countAction();
  drawTypedRoll();
  drawTypedMove();
  $("action-status").textContent = "";
};
// Say it, do it: an attack typed on your own turn ("I drive my blade into the
// third one") opens the Attack card with the enemy and the weapon picked, on
// one tap. Typed as a story line alone, it told the table a hit was coming
// and nobody rolled one. The words go to the story first; the button stays
// for a turn if they were posted the usual way.
let toldMove = null; // { text, turn }: posted, and still not rolled
const turnMark = () => state?.combat ? state.combat.turn + "@" + state.combat.round : "";
function typedMove() {
  const me = myIndex();
  if (me === null || !playsHere() || ended || state?.combat?.turn !== "pc:" + me || heldNow() || !attackSpare()) return null;
  const typed = $("action-text").value.trim();
  if (parseTypedToHit(typed) !== null) return null; // already rolled: "Send 25 to hit"
  const text = typed || (toldMove?.turn === turnMark() ? toldMove.text : "");
  const attacks = attacksFor(me);
  const move = text && attacks.length ? readMove(text, { enemies: state.combat.enemies ?? [], attacks }) : null;
  return move && { ...move, attacks, posted: !typed };
}
// Nothing half-rolled is on the card.
const attackSpare = () => attackFlow.step === "ready" || attackFinished();
function drawTypedMove() {
  const move = typedMove();
  $("action-move").hidden = !move;
  $("action-submit").className = move && !move.posted ? "ghost" : "cta"; // the attack is the one to tap
  if (!move) return;
  setText("action-move-text", move.posted ? "It's in the story. Now roll it:" : "That's an attack, and it's your turn. This tells the story and sets up the roll.");
  setText("action-move-go", moveLabel(move, move.attacks));
}
$("action-text").addEventListener("input", drawTypedMove);
$("action-move-go").onclick = async () => {
  const move = typedMove();
  if (!move) { drawTypedMove(); return; }
  const me = myIndex(), text = $("action-text").value.trim(), turn = turnMark();
  $("action-move-go").disabled = true;
  try {
    if (text) {
      await backend.postAction(room, me, text);
      if ($("action-text").value.trim() === text) $("action-text").value = "";
      countAction();
    }
    toldMove = null;
    $("action-status").textContent = "";
    showTab("combat");
    // Another character, or the turn passed while it posted: the story has it.
    if (myIndex() === me && turnMark() === turn && attackSpare()) {
      drawAttack(); // the card is this character's before anything is picked
      resetAttack();
      if (move.attack !== null) { attackFlow.index = move.attack; attackFlow.level = null; }
      if (move.enemy) attackFlow.resumeTarget = move.enemy;
      drawAttack();
      // Both picked: straight to the roll.
      scrollToCard(move.enemy && move.attack !== null ? $("attack-target").closest("label") : $("attack-card"));
    }
    sync();
  } catch (error) {
    $("action-status").textContent = error.message;
  } finally {
    $("action-move-go").disabled = false;
    drawTypedMove();
  }
};
$("action-form").onsubmit = async event => {
  event.preventDefault();
  const text = $("action-text").value.trim();
  if (!text || !state) return;
  const button = event.submitter;
  button.disabled = true;
  try {
    await backend.postAction(room, Number($("character").value), text);
    $("action-text").value = "";
    countAction();
    $("action-status").textContent = "Added to the story.";
    toldMove = { text, turn: turnMark() };
    drawTypedMove();
    // "I cast Bless" typed out: who gets it is picked on the Bless card.
    if (/\bcast(s|ing)?\s+bless\b/i.test(text) && !$("bless-card").hidden) {
      $("bless-card").open = true;
      scrollToCard($("bless-card"));
      $("bless-status").textContent = "Pick who gets Bless, then tap Cast: that's what adds the 1d4 and uses the slot.";
    }
    await sync();
  } catch (error) {
    $("action-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};

// ── Conditions (kept on this device for each character; changes are posted
// to the table so the DM sees them) ──
// Risky buttons ask for a second tap instead of a native confirm() popup:
// some browsers (automated ones, some in-app views) dismiss those silently,
// so the button looked tapped and nothing happened. The first tap shows the
// question on the button itself; a second tap within 4 seconds does it.
const armedButtons = new WeakMap();
function confirmTap(button, question) {
  const armed = armedButtons.get(button);
  if (armed) {
    clearTimeout(armed.timer);
    armedButtons.delete(button);
    button.textContent = armed.label;
    button.classList.remove("is-armed");
    return true;
  }
  const label = button.textContent;
  button.textContent = question;
  button.classList.add("is-armed");
  armedButtons.set(button, { label, timer: setTimeout(() => {
    if (!armedButtons.has(button)) return;
    armedButtons.delete(button);
    button.textContent = label;
    button.classList.remove("is-armed");
  }, 4000) });
  return false;
}
const conditionKey = () => "dnd-conditions:" + room + ":" + $("character").value;
const conditionByName = Object.fromEntries(conditions.map(condition => [condition.name, condition]));
function activeConditions() {
  try {
    const saved = JSON.parse(storage.get(conditionKey()) ?? "{}");
    return Object.fromEntries(Object.entries(saved).filter(([name, level]) => conditionByName[name] && level > 0));
  } catch {
    return {};
  }
}
const conditionLabel = (name, level) => name + (name === "Exhaustion" ? " " + level : "");
async function setCondition(name, level) {
  const active = activeConditions();
  const before = active[name] ?? 0;
  level = Math.max(0, Math.min(name === "Exhaustion" ? 6 : 1, level));
  if (level === before) return;
  if (level) active[name] = level; else delete active[name];
  const key = conditionKey(); // the character this change is for, even if the picker changes meanwhile
  storage.set(key, JSON.stringify(active));
  if (name === "Concentrating" && !level) {
    // No spell to hold any more: its waiting saves go too.
    const index = Number($("character").value);
    storage.set(pendingKey(), JSON.stringify(pendingSaves().filter(save => save.index !== index)));
    drawConcentration();
  }
  drawConditions();
  const character = selectedCharacter();
  if (!character || !backend.postAction || !Array.isArray(state?.actions) || ended) return;
  // Stepping exhaustion (1 → 2 → 3, or back) posts one line once the taps
  // stop, with where it ended up.
  const index = Number($("character").value);
  if (name === "Exhaustion" && before && level) {
    // Kept per character, so stepping one and then another on a shared phone
    // posts both.
    const pending = exhaustionPosts.get(key) ?? { timer: 0, from: before };
    clearTimeout(pending.timer);
    exhaustionPosts.set(key, pending);
    pending.timer = setTimeout(() => {
      const from = pending.from;
      exhaustionPosts.delete(key);
      const now = readJson(key, {}).Exhaustion ?? 0;
      if (now && now !== from) postCondition(name, now, from, key, index);
    }, 1500);
    $("condition-status").textContent = "";
    return;
  }
  await postCondition(name, level, before, key, index);
}
const exhaustionPosts = new Map(); // condition key → { timer, from }
async function postCondition(name, level, before, key, index) {
  const { icon } = conditionByName[name];
  const text = !level ? "is no longer " + name + (name === "Exhaustion" ? "ed" : "")
    : name === "Exhaustion" ? "has Exhaustion level " + level + " " + icon
    : name === "Concentrating" ? "is concentrating on a spell " + icon
    : "is " + name + " " + icon;
  try {
    await backend.postAction(room, index, text.replace("Exhaustioned", "exhausted"));
    $("condition-status").textContent = "The table can see this.";
    sync();
  } catch (error) {
    // Undo it here so tapping again retries; otherwise the table would never hear.
    const now = readJson(key, {});
    if (before) now[name] = before; else delete now[name];
    storage.set(key, JSON.stringify(now));
    drawConditions();
    $("condition-status").textContent = "Couldn't tell the table (" + error.message + "). Tap it again to retry.";
  }
}
function drawConditions() {
  const active = activeConditions();
  const names = Object.keys(active);
  $("conditions-count").textContent = names.length ? names.length + " active" : "None";
  $("conditions-count").classList.toggle("is-alert", names.length > 0);
  $("condition-active").replaceChildren(...names.map(name => {
    const { icon, text } = conditionByName[name];
    const item = document.createElement("li");
    item.className = "condition";
    const head = document.createElement("div");
    head.className = "condition-head";
    const title = document.createElement("strong");
    title.textContent = icon + " " + conditionLabel(name, active[name]);
    head.append(title);
    if (name === "Exhaustion") {
      const stepper = document.createElement("div");
      stepper.className = "stepper small";
      const minus = document.createElement("button");
      minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "Lower exhaustion");
      minus.onclick = () => setCondition(name, active[name] - 1);
      const plus = document.createElement("button");
      plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "Raise exhaustion");
      plus.onclick = () => setCondition(name, active[name] + 1);
      stepper.append(minus, plus);
      head.append(stepper);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "quiet";
    remove.textContent = "Remove";
    remove.onclick = () => setCondition(name, 0);
    head.append(remove);
    const body = document.createElement("p");
    body.textContent = text;
    item.append(head, body);
    return item;
  }));
  $("condition-grid").replaceChildren(...conditions.map(({ name, icon }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "condition-toggle" + (active[name] ? " is-active" : "");
    button.setAttribute("aria-pressed", String(Boolean(active[name])));
    button.textContent = icon + " " + name;
    button.onclick = () => {
      // Concentrating on someone with no concentration spell is usually a
      // stray tap (it happened in a playtest): ask once more.
      if (name === "Concentrating" && !active[name] && !canConcentrate(selectedCharacter())
        && !confirmTap(button, "🧠 No concentration spell on this sheet. Tap again to mark it anyway")) return;
      setCondition(name, active[name] ? 0 : 1);
    };
    return button;
  }));
  $("condition-badges").hidden = !names.length;
  $("condition-badges").replaceChildren(...names.map(name => {
    const badge = document.createElement("button");
    badge.type = "button";
    badge.className = "badge";
    badge.textContent = conditionByName[name].icon + " " + conditionLabel(name, active[name]);
    badge.onclick = () => { showTab("scene"); $("conditions").scrollIntoView({ behavior: "smooth", block: "center" }); };
    return badge;
  }));
}
// Does this character have anything that needs concentration (a spell on
// the roster or sheet that says so, not "no concentration")?
function canConcentrate(character) {
  if (!character) return true;
  return /(?<!no )concentration/i.test(JSON.stringify(character) + JSON.stringify(sheets[character.name] ?? {}));
}
function conditionRollNotes() {
  if (isHost) return [];
  const active = activeConditions();
  return Object.keys(active).filter(name => conditionByName[name].roll)
    .map(name => conditionByName[name].icon + " " + conditionLabel(name, active[name]) + ": " + conditionByName[name].roll);
}

// ── Dice ──
const dice = { pool: {}, modifier: 0, mode: "normal", label: "", log: [] };
// 3D dice (src/dice3d.js): each die tumbles and lands on its rolled number.
const MAX_SHOWN = 8;
const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
function dieSlot(kind, caption, size) {
  const wrap = document.createElement("div");
  wrap.className = "die";
  const die = createDie(kind, size);
  const label = document.createElement("small");
  label.textContent = caption;
  wrap.append(die.canvas, label);
  return { wrap, die };
}
// d100 is two dice (tens and units); everything else is one.
function diceFor(faces) {
  return faces.flatMap(face => face.sides === 100
    ? [{ ...face, kind: "tens", caption: "d100", label: face.value === undefined ? undefined : percentileLabels(face.value).tens },
       { ...face, kind: "units", caption: "", label: face.value === undefined ? undefined : percentileLabels(face.value).units }]
    : [{ ...face, kind: face.sides, caption: face.dropped ? "not used" : "d" + face.sides, label: face.value === undefined ? undefined : String(face.value) }]);
}
function stageDice(faces) {
  const all = diceFor(faces);
  const shown = all.slice(0, MAX_SHOWN);
  const size = shown.length === 1 ? 132 : shown.length === 2 ? 104 : shown.length <= 4 ? 74 : 52;
  const slots = shown.map(face => ({ face, ...dieSlot(face.kind, face.caption, size) }));
  const more = [];
  if (all.length > MAX_SHOWN) {
    const chip = document.createElement("span");
    chip.className = "dice-more";
    chip.textContent = "+" + (all.length - MAX_SHOWN) + " more";
    more.push(chip);
  }
  $("dice-stage").replaceChildren(...slots.map(slot => slot.wrap), ...more);
  $("dice-stage").hidden = !all.length;
  return slots;
}
function previewDice() {
  drawTablePrompt(); // the real-dice box asks for the right number
  drawInspireDice();
  drawTrainingDie();
  drawBlessDie();
  const parsed = parseDice($("dice-expression").value.trim() || "d20");
  if (!parsed) return stageDice([]);
  const faces = parsed.dice.flatMap(die => Array.from({ length: die.count }, () => ({ sides: die.sides })));
  const single20 = faces.length === 1 && faces[0].sides === 20 && parsed.dice[0].sign === 1;
  if (single20 && dice.mode !== "normal") faces.push({ sides: 20 });
  for (const slot of stageDice(faces)) slot.die.idle();
}
async function spinDice(result) {
  const faces = result.groups.flatMap(group => group.results.map(value => ({ sides: group.sides, value })));
  // Advantage or disadvantage: the d20 that doesn't count sits last, greyed
  // out and captioned "not used", so nobody reads it as the result.
  if (result.dropped !== null) faces.push({ sides: 20, value: result.dropped, dropped: true });
  const slots = stageDice(faces);
  const reduced = reduceMotion();
  await Promise.all(slots.map(({ face, die, wrap }, index) => {
    const color = face.dropped ? "grey" : face.sides === 20 && face.value === 20 ? "gold" : face.sides === 20 && face.value === 1 ? "dark" : "red";
    if (face.dropped) wrap.classList.add("is-dropped");
    return die.roll(face.label, { color, reduced, delay: index * 70 });
  }));
}

function syncDiceExpression() {
  $("dice-expression").value = poolExpression(dice.pool, dice.modifier);
  $("mod-value").textContent = (dice.modifier >= 0 ? "+" : "−") + Math.abs(dice.modifier);
  previewDice();
}
// A skill check ("roll Deception"): the right dice, named, and shared with
// the table so the DM sees "🎲 Deception: 14".
function rollSkill(name, value) {
  openDice(rollableFrom(value) ?? "d20", name, null, rollModeFrom(value));
  if (!$("dice-share-wrap").hidden) {
    $("dice-share").checked = true;
    // Its purpose is filled in too, so a tweaked roll (+1 from a bonus)
    // still says what it's for after the skill label drops away.
    setRollPurpose(name);
    $("dice-for").hidden = false;
  }
}
// One-tap rolls from the character's roll tiles and proficient saves, so
// nobody has to type "d20+9".
function drawDicePresets() {
  // A roll the app is waiting on (death save, initiative, an attack) keeps its
  // own dice: no presets to swap in an unrelated roll.
  drawSkillPicker();
  if (dice.onResult) { $("dice-presets").hidden = true; return; }
  const character = !playsHere() ? null : selectedCharacter();
  const sheet = sheets[character?.name];
  const presets = [];
  for (const [label, value] of sheet?.rolls ?? []) {
    const expression = rollableFrom(value);
    if (expression && !/^AC$/i.test(label)) presets.push([label, expression, rollModeFrom(value)]);
  }
  for (const entry of abilityMods(sheet)) {
    if (entry.proficient && !presets.some(([label]) => label.toUpperCase() === entry.ability + " SAVE")) {
      presets.push([entry.ability + " save", "d20" + (entry.save >= 0 ? "+" : "-") + Math.abs(entry.save)]);
    }
  }
  $("dice-presets").hidden = !presets.length;
  $("dice-presets").replaceChildren(...presets.slice(0, 10).map(([label, expression, mode = "normal"]) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip" + (label === dice.label ? " is-active" : "");
    const name = document.createElement("span");
    name.textContent = label;
    const shown = document.createElement("small");
    shown.textContent = expression;
    chip.append(name, shown);
    chip.onclick = () => {
      dice.pool = {};
      dice.modifier = 0;
      dice.label = label;
      dice.labelFromPurpose = null;
      setDiceMode(mode);
      $("mod-value").textContent = "+0";
      $("dice-expression").value = expression;
      $("dice-label").textContent = label + " · " + expression + (mode === "advantage" ? " (advantage)" : "");
      $("dice-result").hidden = true;
      for (const other of $("dice-presets").children) other.classList.toggle("is-active", other === chip);
      previewDice();
    };
    return chip;
  }));
}
// Every skill on the sheet, one pick away in the dice tray.
function drawSkillPicker() {
  const picker = $("dice-skill");
  const skills = !playsHere() || dice.onResult ? [] : sheets[selectedCharacter()?.name]?.skills ?? [];
  picker.hidden = !skills.length;
  if (!skills.length) return;
  picker.replaceChildren(new Option("Skill check…", ""), ...skills.filter(([, , value]) => rollableFrom(value))
    .map(([name, ability, value]) => new Option(name + " (" + ability + ") " + value, name)));
  picker.value = "";
  picker.onchange = () => {
    const skill = skills.find(([name]) => name === picker.value);
    if (skill) rollSkill(skill[0], skill[2]);
  };
}
// 🧭 Between fights: under "What is … doing?", the skill rolls that fit the
// DM's latest update, one tap each. What's typed in the box goes to the table
// first, then the roll, so the DM reads both. One go each until the DM's next
// update (the dice are still there for anything the DM calls for).
function drawExplore() {
  const box = $("explore");
  const me = Number($("character").value), member = state?.party?.[me];
  const skills = !playsHere() || !member ? [] : sheets[member.name]?.skills ?? [];
  const scene = myScene();
  const picks = ended || state?.combat || !scene || partyHpStatus(hpRecord(me)) === "down" || !backend.postAction || !Array.isArray(state?.actions) || pendingRollAsks(me).some(entry => !entry.answered)
    ? [] : exploreRolls(skills, sceneText(scene));
  box.hidden = !picks.length;
  if (box.hidden) return;
  const done = rolledSince(state.actions, member.name, scene.created);
  setText("explore-hint", done ? "You rolled " + done + ". Over to the DM." : $("action-text").value.trim() ? "Tap one to post that and roll:" : "Or roll something:");
  const key = JSON.stringify([me, done, picks]);
  if (box.drawnFor === key) return; // keep the buttons still under a finger
  box.drawnFor = key;
  $("explore-rolls").replaceChildren(...picks.map(pick => {
    const chip = element("button", "explore-roll");
    chip.type = "button";
    chip.disabled = Boolean(done);
    chip.append(element("span", "explore-icon", pick.icon), element("span", "explore-verb", pick.verb), element("b", "", String(pick.value).match(/[+−-]\d+/)?.[0] ?? pick.value));
    chip.setAttribute("aria-label", pick.verb + ": roll " + pick.name + " " + pick.value);
    chip.onclick = () => exploreRoll(pick);
    return chip;
  }));
}
// Rolls at once and shares it. What's typed goes out with it (landRoll), so a
// roll that's never made leaves the words in the box.
function exploreRoll(pick) {
  if (!state || $("explore").hidden) return;
  $("action-status").textContent = "";
  rollSkill(pick.name, pick.value);
  dice.quick = true;
  rollNow({ look: true });
}
$("action-text").addEventListener("input", drawExplore);
// Every skill on the Sheet tab, one tap each: the trained ones in gold.
function drawSheetSkills() {
  const skills = (!playsHere() || ended ? [] : sheets[selectedCharacter()?.name]?.skills ?? []).filter(([, , value]) => rollableFrom(value));
  $("skills-sheet").hidden = !skills.length;
  if (!skills.length) return;
  renderInto($("skills-grid"), skills.map(([name, ability, value, note]) => {
    const tile = element("button", "skill-tile" + (note ? " is-trained" : ""));
    tile.type = "button";
    tile.dataset.skill = name;
    tile.append(element("span", "", name), element("b", "", value));
    tile.setAttribute("aria-label", "Roll " + name + " " + value + " (" + ability + (note ? ", " + note : "") + ")");
    return tile;
  }));
}
$("skills-grid").onclick = event => {
  const name = event.target.closest("[data-skill]")?.dataset.skill;
  const skill = name && (sheets[selectedCharacter()?.name]?.skills ?? []).find(entry => entry[0] === name);
  if (skill) rollSkill(skill[0], skill[2]);
};
// The Sheet tab's shortcuts: a chip for each card that's there.
function drawSheetJump() {
  for (const chip of $("sheet-jump").querySelectorAll("[data-jump]")) {
    const target = $(chip.dataset.jump);
    chip.hidden = !target || target.hidden;
  }
}
for (const chip of $("sheet-jump").querySelectorAll("[data-jump]")) chip.onclick = () => {
  const target = $(chip.dataset.jump);
  if (target.tagName === "DETAILS") target.open = true;
  scrollToCard(target);
};
// Skill checks on the Combat tab: the proficient ones as chips, the rest in a list.
function drawCombatSkills() {
  const skills = (!playsHere() || ended ? [] : sheets[selectedCharacter()?.name]?.skills ?? []).filter(([, , value]) => rollableFrom(value));
  $("combat-skills-card").hidden = !skills.length;
  if (!skills.length) return;
  $("combat-skills").replaceChildren(...skills.filter(([, , , note]) => note).map(([name, , value]) => {
    const chip = element("button", "chip", name + " " + value);
    chip.type = "button";
    chip.onclick = () => rollSkill(name, value);
    return chip;
  }));
  const more = $("combat-skill-more");
  more.replaceChildren(new Option("Another skill…", ""), ...skills.filter(([, , , note]) => !note).map(([name, ability, value]) => new Option(name + " (" + ability + ") " + value, name)));
  more.value = "";
  more.onchange = () => {
    const skill = skills.find(([name]) => name === more.value);
    more.value = "";
    if (skill) rollSkill(skill[0], skill[2]);
  };
}
// Every roll starts at Normal unless the caller says otherwise: advantage from
// one roll (Reckless, a sheet's "adv.") must never carry into the next.
function openDice(expression = "", label = "", onResult = null, mode = "normal") {
  dice.locked = false;
  $("dice-roll").disabled = false;
  setDiceMode(mode);
  dice.rollId = (dice.rollId ?? 0) + 1; // a roll still tumbling from before won't land here
  dice.onResult = onResult;
  dice.pool = {};
  dice.modifier = 0;
  dice.label = label;
  dice.labelFromPurpose = null;
  dice.trained = false;
  dice.quick = false; // a one-tap roll from the Scene tab: the tray closes by itself
  dice.ask = null;
  $("dice-bless").checked = true;
  $("mod-value").textContent = "+0";
  $("dice-expression").value = expression;
  $("dice-label").textContent = label ? label + " · " + expression : "";
  $("dice-result").hidden = true;
  drawRealDice();
  $("dice-status").textContent = "";
  drawInspireDice();
  const canShare = Boolean(backend.postAction) && Array.isArray(state?.actions) && playsHere() && !ended && !onResult;
  $("dice-share-wrap").hidden = !canShare;
  setRollPurpose("");
  $("dice-for").hidden = !$("dice-share").checked;
  const notes = conditionRollNotes();
  $("dice-conditions").hidden = !notes.length;
  $("dice-conditions").textContent = notes.join(" ");
  $("dice-tray").hidden = false;
  drawDicePresets();
  // Nothing chosen yet: start from a plain d20 so Roll always works.
  if (!expression) $("dice-expression").value = "d20";
  previewDice();
  document.body.classList.add("no-scroll");
}
function closeDice() {
  if (dice.locked) { dice.locked = false; $("dice-roll").disabled = false; }
  $("dice-tray").hidden = true;
  document.body.classList.remove("no-scroll");
}
// One tap: the tray that just opened rolls by itself, so the player still sees
// the dice land. It waits for them when there's something to decide first: real
// dice at this table, a condition that changes the roll, or (look) a star or a
// training die they could spend on it.
function rollNow({ look = false, sure = false } = {}) {
  if ($("dice-tray").hidden || dice.locked || realDice()) return false;
  if (!sure && (!$("dice-conditions").hidden || (look && !($("dice-inspire").hidden && $("dice-training").hidden)))) return false;
  $("dice-roll").onclick();
  return true;
}
$("dice-fab").onclick = () => openDice();
$("dice-close").onclick = closeDice;
$("dice-tray").onclick = event => { if (event.target === $("dice-tray")) closeDice(); };
document.addEventListener("keydown", event => { if (event.key === "Escape" && !$("dice-tray").hidden) closeDice(); });
for (const button of $("dice-buttons").children) {
  button.onclick = () => {
    const sides = button.dataset.sides;
    if (!Object.keys(dice.pool).length && $("dice-expression").value && !dice.label) dice.pool = {};
    dice.label = "";
    $("dice-label").textContent = "";
    dice.pool[sides] = (dice.pool[sides] ?? 0) + 1;
    syncDiceExpression();
  };
}
// −/+ adjust the roll that's showing: "d20+11" becomes "d20+12", not "d20+1".
function stepModifier(change) {
  if (!Object.keys(dice.pool).length) {
    const parsed = parseDice($("dice-expression").value.trim() || "d20");
    dice.pool = {};
    dice.modifier = 0;
    if (parsed && parsed.dice.length && parsed.dice.every(die => die.sign === 1)) {
      for (const die of parsed.dice) dice.pool[die.sides] = (dice.pool[die.sides] ?? 0) + die.count;
      dice.modifier = parsed.modifier;
    } else {
      dice.pool = { 20: 1 };
    }
  }
  dice.modifier += change;
  dice.label = "";
  $("dice-label").textContent = "";
  syncDiceExpression();
}
$("mod-minus").onclick = () => stepModifier(-1);
$("mod-plus").onclick = () => stepModifier(1);
$("dice-expression").oninput = () => {
  dice.pool = {}; dice.modifier = 0; $("mod-value").textContent = "+0";
  // An edited roll is no longer the quick-roll it started from ("Damage"):
  // drop its label so the log doesn't call "d6: 3" Damage. A roll the app
  // is waiting on (an attack, a death save) keeps its label.
  if (!dice.onResult && dice.label) {
    dice.label = "";
    $("dice-label").textContent = "";
    for (const chip of $("dice-presets").children) chip.classList.remove("is-active");
  }
  previewDice();
};
for (const button of $("dice-mode").children) {
  button.onclick = () => {
    dice.mode = button.dataset.mode;
    for (const other of $("dice-mode").children) other.classList.toggle("is-active", other === button);
    drawInspireDice();
    previewDice();
  };
}
$("dice-clear").onclick = () => openDice();
// A shared roll from the plain tray says what it's for ("🎲 Stealth: 14"), so
// the DM never has to guess. Sheet rolls carry their own label.
function setRollPurpose(text) {
  $("dice-for-text").value = text;
  // A label a purpose chip put there ("Stealth") goes when the purpose
  // changes, so the roll posts as what the player picked now.
  if (dice.labelFromPurpose && dice.labelFromPurpose !== text) {
    dice.label = "";
    dice.labelFromPurpose = null;
    $("dice-label").textContent = "";
  }
  for (const chip of $("dice-for").querySelectorAll(":scope > .chip")) chip.classList.toggle("is-active", chip.textContent === text);
  if (!/^(Saving throw|Check|Attack|Damage)$/.test(text)) $("dice-ability").hidden = true;
  drawTrainingDie();
  drawBlessDie();
}
// Put a roll in the tray with the character's own bonus, as a preset does.
function setDiceRoll(label, expression, mode = "normal") {
  dice.pool = {};
  dice.modifier = 0;
  dice.label = label;
  dice.labelFromPurpose = label;
  setDiceMode(mode);
  $("mod-value").textContent = "+0";
  $("dice-expression").value = expression;
  $("dice-label").textContent = label + " · " + expression + (mode === "advantage" ? " (advantage)" : "");
  $("dice-result").hidden = true;
  for (const other of $("dice-presets").children) other.classList.remove("is-active");
  previewDice();
}
const withBonus = bonus => "d20" + (bonus >= 0 ? "+" : "-") + Math.abs(bonus);
const ABILITY_NAMES = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };
// A purpose chip (or a typed skill) that names a roll on the sheet sets the
// dice too: Stealth is d20 + Stealth, not a bare d20. Saving throw and Check
// ask which ability first, so the modifier is never left off.
function pickRollPurpose(text) {
  setRollPurpose(text);
  const sheet = !playsHere() ? null : sheets[selectedCharacter()?.name];
  const box = $("dice-ability");
  if (/^(Saving throw|Check)$/.test(text) && abilityMods(sheet).length) {
    const save = text === "Saving throw";
    box.replaceChildren(element("span", "fineprint", save ? "Which save?" : "Which ability?"), ...abilityMods(sheet).map(entry => {
      const bonus = save ? entry.save : entry.mod;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (save && entry.proficient ? " is-proficient" : "");
      chip.textContent = entry.ability + " " + (bonus >= 0 ? "+" : "−") + Math.abs(bonus) + (save && entry.proficient ? " ●" : "");
      chip.onclick = () => {
        const label = ABILITY_NAMES[entry.ability] + (save ? " save" : " check");
        setDiceRoll(label, withBonus(bonus));
        setRollPurpose(label);
        box.hidden = true;
      };
      return chip;
    }));
    box.hidden = false;
    box.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    return;
  }
  // Attack and Damage list the character's own attacks, with their numbers.
  const attacks = /^(Attack|Damage)$/.test(text) && playsHere() ? attacksFor(Number($("character").value)).filter(attack => !attack.heal && (text === "Damage" ? attack.damage : !attack.save && !attack.area && Number.isFinite(Number(attack.hit)))) : [];
  if (attacks.length) {
    const damage = text === "Damage";
    box.replaceChildren(element("span", "fineprint", damage ? "Which damage?" : "Which attack?"), ...attacks.map(attack => {
      const expression = damage ? attack.damage : withBonus(Number(attack.hit));
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = attack.name + " " + expression;
      chip.onclick = () => {
        const label = attack.name + (damage ? " damage" : " to hit");
        setDiceRoll(label, expression);
        setRollPurpose(label);
        box.hidden = true;
      };
      return chip;
    }));
    box.hidden = false;
    box.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    return;
  }
  const skill = (sheet?.skills ?? []).find(([name]) => name.toLowerCase() === text.toLowerCase());
  const expression = skill && rollableFrom(skill[2]);
  if (expression) setDiceRoll(skill[0], expression, rollModeFrom(skill[2]));
}
for (const chip of $("dice-for").querySelectorAll(":scope > .chip")) chip.onclick = () => chip.classList.contains("is-active") ? setRollPurpose("") : pickRollPurpose(chip.textContent);
$("dice-for-text").oninput = () => {
  drawBlessDie();
  const typed = $("dice-for-text").value.trim();
  if (dice.labelFromPurpose && dice.labelFromPurpose !== typed) {
    dice.label = "";
    dice.labelFromPurpose = null;
    $("dice-label").textContent = "";
  }
  for (const chip of $("dice-for").querySelectorAll(":scope > .chip")) chip.classList.toggle("is-active", chip.textContent === typed);
  const sheet = !playsHere() ? null : sheets[selectedCharacter()?.name];
  if ((sheet?.skills ?? []).some(([name]) => name.toLowerCase() === typed.toLowerCase())) pickRollPurpose(typed);
};
$("dice-share").onchange = () => { $("dice-for").hidden = !$("dice-share").checked; };
$("dice-roll").onclick = async () => {
  if (dice.locked) return;
  const purpose = $("dice-for-text").value.trim();
  if (!$("dice-share-wrap").hidden && $("dice-share").checked && !dice.label && !purpose) {
    $("dice-status").textContent = "What's this roll for? Pick one above (or type it), or untick Share.";
    $("dice-for").scrollIntoView?.({ block: "nearest" });
    return;
  }
  const expression = $("dice-expression").value.trim() || "d20";
  const result = roll(expression, { mode: dice.mode });
  if (!result) {
    $("dice-status").textContent = "Try something like d20+5, 2d6+3, or 1d12+7.";
    return;
  }
  await landRoll(blessResult(result), purpose);
};
// Real dice at the table: the same roll, from the number the player enters,
// so crits, death saves, attacks and sharing all work as with the app's dice.
$("dice-table").onsubmit = async event => {
  event.preventDefault();
  if (dice.locked) return; // the card already has its roll (see Roll's lock)
  const purpose = $("dice-for-text").value.trim();
  if (!$("dice-share-wrap").hidden && $("dice-share").checked && !dice.label && !purpose) {
    $("dice-status").textContent = "What's this roll for? Pick one above (or type it), or untick Share.";
    return;
  }
  const expression = $("dice-expression").value.trim() || "d20";
  const result = tableRoll(expression, $("dice-table-value").value, dice.mode);
  if (!result) {
    $("dice-status").textContent = parseDice(expression)?.dice.length
      ? "Those dice can't show " + $("dice-table-value").value + ". Check what you rolled and try again."
      : "Pick the dice first (like d20+5 or 2d6+3).";
    return;
  }
  $("dice-table-value").value = "";
  await landRoll(blessResult(result), purpose);
};
// Real dice are opt-in per phone: a group that rolls its own turns the box on
// once and it stays on; everyone else never sees it.
const REAL_DICE_KEY = "dnd-real-dice";
const realDice = () => storage.get(REAL_DICE_KEY) === "1";
function drawRealDice() {
  $("dice-table").hidden = !realDice();
  $("dice-real-on").hidden = realDice();
}
$("dice-real-on").onclick = () => { storage.set(REAL_DICE_KEY, "1"); drawRealDice(); $("dice-table-value").focus(); };
$("dice-real-off").onclick = () => { storage.set(REAL_DICE_KEY, "0"); drawRealDice(); };
function drawTablePrompt() {
  const expression = $("dice-expression").value.trim() || "d20";
  $("dice-table-label").textContent = "Rolled real dice? " + (tablePrompt(expression, dice.mode) || "Pick the dice first.");
}
async function landRoll(result, purpose) {
  $("dice-status").textContent = "";
  $("dice-result").hidden = true;
  $("dice-roll").disabled = true;
  // What this roll is for, taken now: the tray can be cleared or reopened
  // for another roll while the dice are still tumbling.
  const rollId = dice.rollId = (dice.rollId ?? 0) + 1;
  const { label, onResult, ask: asked, quick } = dice;
  const share = !$("dice-share-wrap").hidden && $("dice-share").checked;
  try {
    if (!result.table) await spinDice(result); // real dice already landed
  } finally {
    $("dice-roll").disabled = false;
  }
  if (rollId !== dice.rollId) return;
  $("dice-total").textContent = String(result.total);
  $("dice-tag").textContent = result.critical ? "NATURAL 20" : result.fumble ? "NATURAL 1" : result.mode !== "normal" ? result.mode.toUpperCase() : "";
  $("dice-result").className = "dice-result" + (result.critical ? " is-crit" : result.fumble ? " is-fumble" : "");
  $("dice-breakdown").textContent = result.expression + " → " + result.breakdown;
  $("dice-result").hidden = false;
  $("dice-result").animate?.([{ transform: "scale(.92)", opacity: .4 }, { transform: "scale(1)", opacity: 1 }], { duration: 220, easing: "ease-out" });
  if (!(result.groups.length === 1 && result.groups[0].sides === 20 && result.groups[0].count === 1)) {
    lastDamageRoll = { total: result.total, label: label || result.expression };
  }
  let name = label || (purpose ? purpose + " (" + result.expression + ")" : result.expression);
  let ask = asked;
  // Rolled from a chip or the plain tray while the DM waits on that very roll:
  // it's the answer, with the DC on it, so nobody has to roll it twice.
  if (!ask && !onResult && share) {
    const owed = pendingRollAsks(Number($("character").value)).find(entry => !entry.answered && entry.ask.kind !== "attack" && answersRollAsk("🎲 " + name + ": " + result.total, entry.ask));
    if (owed) { ask = owed.ask; name = rollAskLabel(ask); }
  }
  dice.log.unshift(name + ": " + result.total + " (" + result.breakdown + ")");
  dice.log = dice.log.slice(0, 8);
  list("dice-log", dice.log);
  if (onResult) {
    // The card (attack, death save, initiative…) has its roll: Roll is
    // locked until the tray is opened again, so a second tap can't show a
    // different number than the one that counted.
    $("dice-roll").disabled = true;
    dice.locked = true;
    drawInspireDice();
    await onResult(result.total, result);
    return;
  }
  if (quick) { // one go: Roll stays locked while the number shows
    $("dice-roll").disabled = true;
    dice.locked = true;
    drawInspireDice();
  }
  if (share) {
    const text = ("🎲 " + name + ": " + result.total + " (" + result.breakdown + (result.mode !== "normal" ? ", " + result.mode : "") + ")" + rollAskVerdict(ask, result.total)).slice(0, ACTION_MAX);
    try {
      const said = quick ? $("action-text").value.trim() : "";
      if (said) { // what they're doing first, then how it went
        await backend.postAction(room, Number($("character").value), said);
        if ($("action-text").value.trim() === said) $("action-text").value = "";
        countAction();
      }
      await backend.postAction(room, Number($("character").value), text);
      $("dice-status").textContent = "Shared with the table.";
      sync();
      // A roll the DM asked for is done once it's shared: the tray closes
      // (after a moment to see the number), unless another roll has started.
      if (ask || quick) setTimeout(() => { if (rollId === dice.rollId) closeDice(); }, 1500);
    } catch (error) {
      $("dice-status").textContent = error.message;
      if (quick && rollId === dice.rollId) { dice.locked = false; $("dice-roll").disabled = false; } // it never reached the table
    }
  }
}

// ── Combat mode: the DM starts it from the encounter tracker; every phone
// sees the initiative order, whose turn it is, and enemies as Healthy,
// Bloodied, or Down (never their HP). ──
const STATUS_TEXT = { ok: "Healthy", bloodied: "Bloodied", down: "Down" };
let combatTimer;
function myIndex() { return !playsHere() ? null : Number($("character").value); }
// Player tools (roll requests, the dice tray's sharing and skills, the attack
// card, death saves) are on for players, and for the host when Claude is the
// DM: the host plays a character then, often the whole party from one phone.
function playsHere() { return !isHost || aiDmEnabled(); }
function liveOrder() {
  if (!state?.combat) return [];
  // The DM's phone uses its own (freshest) enemies.
  const combat = isHost && encounterLoaded ? { ...state.combat, enemies: publicEnemies(enemies) } : state.combat;
  return combatOrder(combat, state.party);
}
const initiativeEntry = () => (sheets[selectedCharacter()?.name]?.rolls ?? []).find(([label]) => /initiative/i.test(label));
function initiativeExpression() {
  const entry = initiativeEntry();
  return (entry && rollableFrom(entry[1])) || "d20";
}
// Feral Instinct ("+2 adv."): initiative rolls with advantage.
const initiativeMode = () => rollModeFrom(initiativeEntry()?.[1] ?? "");
// ── Sound: short chimes and effects made right here (no audio files). A
// browser only plays sound after a tap, so the first tap anywhere unlocks it. ──
let audio = null;
function audioContext() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== "running") audio.resume()?.catch?.(() => {}); // "interrupted" too: an iPhone back from a call or lock
    return audio;
  } catch { return null; }
}
// On a touch screen the browser counts the finger coming up, not going down,
// and a phone back from another app has to be unlocked again: so every tap.
for (const tap of ["pointerup", "touchend", "click", "keydown"]) document.addEventListener(tap, () => { if (audio?.state !== "running") audioContext(); }, { passive: true });
// notes: [[frequency, seconds]], played one after another.
function tone(notes, { type = "sine", gain = 0.14 } = {}) {
  const ctx = audioContext();
  if (!ctx) return;
  let at = ctx.currentTime + 0.02;
  for (const [frequency, length] of notes) {
    const osc = ctx.createOscillator();
    const level = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, at);
    level.gain.setValueAtTime(gain, at);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(level).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
    at += length * 0.8;
  }
}
// A rattle of dice: short bursts of noise.
function rattle() {
  const ctx = audioContext();
  if (!ctx) return;
  for (let hit = 0; hit < 5; hit++) {
    const length = 0.04;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    level.gain.value = 0.25;
    source.buffer = buffer;
    source.connect(level).connect(ctx.destination);
    source.start(ctx.currentTime + 0.02 + hit * (0.05 + Math.random() * 0.05));
  }
}
const SOUNDS = {
  turn: () => tone([[660, 0.14], [880, 0.14], [1175, 0.34]], { type: "triangle", gain: 0.4 }),
  roll: () => tone([[740, 0.12], [988, 0.12], [740, 0.12], [988, 0.24]], { type: "triangle", gain: 0.35 }),
  gold: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.4]], { type: "triangle", gain: 0.16 }),
  red: () => tone([[98, 0.25], [98, 0.25], [73, 0.5]], { type: "square", gain: 0.08 }),
  dark: () => tone([[392, 0.22], [370, 0.22], [349, 0.5]], { type: "sawtooth", gain: 0.06 }),
  dice: rattle,
  // A boss's walkout: two drum hits, then a big minor chord over a third.
  sting: () => { boom(0); boom(0.42); boom(0.9, { gain: 0.6, length: 1.1 }); chord(0.9, [147, 220, 294, 349], 1.6); chord(0.9, [73.5], 1.6, { type: "triangle", gain: 0.12 }); },
  // One heartbeat: lub-dub.
  heart: () => { boom(0, { from: 75, to: 40, length: 0.16, gain: 0.45 }); boom(0.2, { from: 62, to: 36, length: 0.2, gain: 0.3 }); }
};
// A drum hit: a low tone falling in pitch.
function boom(after = 0, { from = 130, to = 38, length = 0.6, gain = 0.5 } = {}) {
  const ctx = audioContext();
  if (!ctx) return;
  const at = ctx.currentTime + 0.02 + after;
  const osc = ctx.createOscillator();
  const level = ctx.createGain();
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  level.gain.setValueAtTime(gain, at);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(level).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}
// Notes held together, swelling in and fading out.
function chord(after, frequencies, length, { type = "sawtooth", gain = 0.045 } = {}) {
  const ctx = audioContext();
  if (!ctx) return;
  const at = ctx.currentTime + 0.02 + after;
  for (const frequency of frequencies) {
    const osc = ctx.createOscillator();
    const level = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, at);
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(gain, at + 0.08);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(level).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
}

// Your turn, or the DM asking you for a roll: a chime and a buzz, on every
// phone that plays (switch off per phone with the 🔔).
// Bigger text on this phone, for reading across the table.
const BIG_TEXT = "dnd-big-text";
function drawBigText() {
  const on = storage.get(BIG_TEXT) === "1";
  document.documentElement.classList.toggle("big-text", on);
  $("big-text").setAttribute("aria-pressed", String(on));
  $("big-text").hidden = boardMode;
}
$("big-text").onclick = () => {
  storage.set(BIG_TEXT, storage.get(BIG_TEXT) === "1" ? "0" : "1");
  drawBigText();
};
queueMicrotask(drawBigText); // after the whole module has loaded (boardMode is set further down)
const ALERTS = "dnd-alerts";
const alertsOn = () => storage.get(ALERTS) !== "0";
function drawAlerts() {
  $("alerts").hidden = boardMode || !state || !playsHere();
  $("alerts").setAttribute("aria-pressed", String(alertsOn()));
  $("alerts").setAttribute("aria-label", "Turn and roll alerts: " + (alertsOn() ? "on" : "off"));
  $("alerts").textContent = alertsOn() ? "🔔" : "🔕";
}
$("alerts").onclick = () => {
  storage.set(ALERTS, alertsOn() ? "0" : "1");
  drawAlerts();
  keepAwake();
  if (alertsOn()) soundAlert("turn");
};
// kind: "turn" or "roll". The call across the top always shows; the sound and
// the buzz follow the 🔔 button.
function alertMe(kind, text = "", index = myIndex()) {
  if (boardMode) return;
  showCall(kind, text, index);
  soundAlert(kind);
}
function soundAlert(kind) {
  if (!alertsOn()) return;
  navigator.vibrate?.(kind === "turn" ? [200, 80, 200, 80, 300] : [150, 60, 150]);
  // An iPhone's silent switch mutes web sounds unless the page says this one
  // matters. Only for the chime, and never on the host's phone (its mic).
  const session = isHost ? null : navigator.audioSession;
  try { if (session) session.type = "playback"; } catch {}
  SOUNDS[kind]?.();
  if (session) setTimeout(() => { try { session.type = "auto"; } catch {} }, 1500);
}
// "YOUR TURN" across the top of the phone, on any tab, until it's tapped, the
// turn or the request is over. Your turn sounds once more if it's left alone
// and leaves after a minute; a roll the table is waiting on keeps asking.
const CALL_NUDGE = 25000, CALL_ENDS = 60000;
const call = { kind: "", index: null, nudge: 0, end: 0 };
// index: whose turn or roll it is; on a shared phone, not always the picked one.
function showCall(kind, text, index = myIndex()) {
  if (boardMode) return; // the TV is nobody's phone
  const who = partyName(index ?? -1)?.replace(/^The /, "") ?? "";
  call.kind = kind;
  call.index = index;
  $("turn-call").className = "turn-call is-" + kind;
  $("turn-call-title").textContent = kind === "turn" ? "⚔️ Your turn" + (who ? ", " + who : "") + "!" : "🎲 " + (who ? who + ": roll" : "Roll") + " needed";
  $("turn-call-text").textContent = text || (kind === "turn" ? "Tap to take it." : "Tap to see it.");
  $("turn-call").hidden = false;
  clearTimeout(call.nudge);
  clearTimeout(call.end);
  let nudges = kind === "roll" ? 6 : 1;
  const nudge = () => {
    if ($("turn-call").hidden) return;
    if (!document.hidden) soundAlert(kind);
    if (--nudges) call.nudge = setTimeout(nudge, CALL_NUDGE);
  };
  call.nudge = setTimeout(nudge, CALL_NUDGE);
  if (kind !== "roll") call.end = setTimeout(hideCall, CALL_ENDS);
}
function hideCall() {
  $("turn-call").hidden = true;
  call.kind = "";
  clearTimeout(call.nudge);
  clearTimeout(call.end);
}
$("turn-call").onclick = () => {
  const { kind, index } = call;
  hideCall();
  if (index !== null && index !== myIndex() && state?.party?.[index]) {
    // A story action still being typed belongs to the character it was written for.
    if ($("action-text").value.trim()) $("notice").textContent = "Post or clear the action you're typing, then pick " + partyName(index).replace(/^The /, "") + ".";
    else { $("character").value = String(index); $("character").onchange(); }
  }
  showTab(state?.combat ? "combat" : "scene");
  const waiting = [...document.querySelectorAll(".conc-save"), $("roll-asks"), $("oa-prompt")].find(box => !box.hidden && box.offsetParent);
  scrollToCard(kind === "roll" && waiting ? waiting : $(state?.combat ? "combat-head" : "roll-asks"));
};
// Another character picked: the old one's call goes, and what this one already
// owes shows (drawRollAsks).
function newHeroCall() {
  hideCall();
  askAlertsSeen = null;
}
// Over without a tap: the turn passed, or nothing is waiting on this phone.
function settleCall() {
  if (!call.kind) return;
  const { index } = call;
  const over = index === null || ended || heldNow() || (call.kind === "turn" ? state?.combat?.turn !== "pc:" + index
    : !pendingRollAsks(index).some(({ answered }) => !answered) && $("oa-prompt").hidden && !pendingSaves().some(save => save.index === index));
  if (over) hideCall();
}

// One phone playing the whole party (the AI DM's host): in a fight, it
// switches to whoever's turn it is, so their attack card and spells are ready.
const AI_DM_FOLLOW = () => "dnd-aidm-follow:" + room;
const followsTurn = () => isHost && aiDmEnabled() && storage.get(AI_DM_FOLLOW()) === "1";
$("ai-dm-follow").onchange = () => {
  storage.set(AI_DM_FOLLOW(), $("ai-dm-follow").checked ? "1" : "0");
  aiDmLog($("ai-dm-follow").checked ? "This phone follows the turn in a fight." : "This phone stays on the character you pick.");
};

function combatChanged(previous, previousCached = false) {
  const before = previous?.combat;
  const now = state.combat;
  // A new fight (or one that ended), or a round lower than a saved one: the
  // death-save round lock belongs to the old fight.
  if (!before !== !now || (before && now && now.round < before.round)) forgetDeathRounds();
  // A fight starting or ending (or its round going back) on this page, or no
  // fight at all on opening the table: last fight's turn records don't apply.
  if (previous ? !before !== !now || (before && now && now.round < before.round) : !now) forgetTurns();
  drawCombat();
  keepAwake();
  if (!before && now) {
    // Don't pull a player away from an action they're still typing.
    if (playsHere() && !$("action-text").value.trim()) showTab("combat");
    $("tab-combat").classList.toggle("has-news", currentTab !== "combat");
    if (playsHere() && $("action-text").value.trim()) $("notice").textContent = "Combat started: post your action, then open the Combat tab.";
  }
  if (before && !now) {
    if (!isHost && !resShared()) endRages(); // shared resources: the DM's End combat did it
    if (currentTab === "combat") showTab("scene");
    $("notice").textContent = "Combat ended.";
    setTimeout(() => { if ($("notice").textContent === "Combat ended.") $("notice").textContent = ""; }, 6000);
  }
  const turnPc = /^pc:(\d+)$/.exec(now?.turn ?? "");
  if (turnPc && before?.turn !== now.turn && followsTurn() && $("character").value !== turnPc[1] && state.party[Number(turnPc[1])]) {
    // A story action still being typed belongs to the character it was
    // written for: switching now would post it as someone else.
    if ($("action-text").value.trim()) {
      $("notice").textContent = "It's " + partyName(Number(turnPc[1])).replace(/^The /, "") + "'s turn: post or clear " + partyName(Number($("character").value)).replace(/^The /, "") + "'s action first, then pick them.";
    } else {
      $("character").value = turnPc[1];
      $("character").onchange();
      drawCombat();
    }
  }
  const mine = "pc:" + myIndex();
  if (now && playsHere() && now.turn === mine && before?.turn !== mine) {
    // A new turn starts at Attack: last turn's finished attack (sent, missed)
    // mustn't make the guide jump straight to End turn.
    // An attack still in flight (rolled, waiting for the DM's call, a hit
    // not yet rolled for damage) carries over: it belongs to this turn.
    if (attackFinished()) { resetAttack(); drawAttack(); }
    // A turn that started before this phone (re)loaded isn't news to chime
    // about: the welcome-back line says "your turn" instead (showRightNow).
    if (previous && !previousCached && !heldNow()) alertMe("turn");
    setReaction(myIndex(), false); // a reaction comes back at the start of your turn
    if (followsTurn() && currentTab !== "combat") showTab("combat");
    else if (currentTab !== "combat") $("tab-combat").classList.add("has-news");
  }
}
async function publishCombat(changes = {}) {
  clearTimeout(combatTimer);
  if (!("turn" in changes) && !changes.reset) {
    // Only the enemies changed. The server updates just the enemies of a fight
    // that's still on, so this can't put back a turn a player just passed or
    // reopen a fight the DM just ended.
    if (!state?.combat) return;
    const shown = publicEnemies(enemies);
    try {
      await backend.combatEnemies(room, shown);
    } catch (error) {
      if (!/could not find the function/i.test(error.message)) throw error;
      // Before migration 0012: re-read the turn, then write it back with the enemies.
      const fresh = await backend.room(room);
      if (!fresh.combat) return;
      await backend.combatSet(room, { round: fresh.combat.round, turn: fresh.combat.turn, enemies: shown });
    }
    if (state.combat) state.combat = { ...state.combat, enemies: shown };
    drawCombat();
    return;
  }
  const current = state?.combat ?? { round: 1, turn: null };
  const payload = {
    round: changes.round ?? current.round,
    turn: "turn" in changes ? changes.turn : current.turn,
    enemies: publicEnemies(enemies),
    reset: Boolean(changes.reset)
  };
  await backend.combatSet(room, payload);
  state.combat = { ...current, ...payload, party: changes.reset ? {} : current.party ?? {} };
  delete state.combat.reset;
  drawCombat();
}
function schedulePublish() {
  clearTimeout(combatTimer);
  combatTimer = setTimeout(() => publishCombat().catch(error => { $("enc-combat-status").textContent = error.message; }), 350);
}

// ── Turn guide: the one next thing to do, at the top of the Combat tab, so a
// first-time player falls into the loop: initiative → attack → send → end turn.
const GUIDE_STEPS = ["Turn order", "Attack", "Send to DM", "End turn"];
let guideAction = null;
function drawTurnGuide() {
  const guide = $("turn-guide");
  const hint = $("guide-hint");
  const go = $("guide-go");
  const combat = state?.combat;
  $("combat-end-turn").classList.remove("is-next");
  if (!combat || !playsHere() || ended || boardMode || onHold()) { guide.hidden = hint.hidden = go.hidden = true; return; }
  const me = myIndex();
  const myTurn = combat.turn === "pc:" + me;
  const rolled = Number.isFinite(combat.party?.[me]);
  const down = (hpRecord(me)?.hp ?? 1) <= 0;
  const canSend = Boolean(backend.postAction) && Array.isArray(state?.actions);
  let step = 0;
  let text = "";
  let label = "";
  guideAction = null;
  const toAttack = () => { showTab("combat"); scrollToCard($("attack-card")); };
  if (isSittingOut(combat, me)) {
    text = "You're sitting out this fight: you're somewhere else in the story. Post what you're doing in the Scene tab.";
  } else if (!rolled) {
    text = "Roll initiative (a d20) to find out when your turn comes.";
    label = "🎲 Roll initiative";
    guideAction = () => $("init-roll").click();
  } else if (!myTurn) {
    step = 1;
    text = combat.turn ? "Not your turn yet. Pick your next attack and target now, and it's one tap when your turn comes." : "Waiting for the DM to start round 1.";
    if (!combat.turn) $("combat-turn").textContent = "Initiative " + combat.party[me];
  } else if (down) {
    step = 1;
    text = "You're down at 0 HP: roll a death save, then end your turn.";
    label = "💀 Roll death save";
    guideAction = () => { showTab("sheet"); document.querySelector("#hp-sheet .death-saves")?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  } else if (attackFlow.step === "damage" && canSend && !attackFlow.sent.length) {
    step = 2;
    text = "Send the damage to the DM: it lands on the enemy you picked.";
    label = "📨 Send " + attackFlow.damage + " to the DM";
    guideAction = () => {
      const send = [...$("attack-steps").querySelectorAll("button")].find(button => /^Send /.test(button.textContent) && !button.disabled);
      if (send) send.click(); else toAttack();
    };
  } else if ((attackFlow.step === "damage" && (attackFlow.sent.length || !canSend)) || attackFlow.step === "miss") {
    step = 3;
    const made = attacksThisTurn(me);
    const per = attacksFor(me)[attackFlow.index]?.perAction ?? 0;
    const cap = per ? attackCap(me, per) : 0;
    text = per && made < cap
      ? "You get " + (cap - made) + " more attack" + (cap - made === 1 ? "" : "s") + ": tap Next attack on the card. Or end your turn."
      : attacksSpent(me) ? "That's your attacks for this turn. End your turn so the next player goes."
      : actionSpent(me) ? "Your action is used. You still have a bonus action (" + [...bonusAttacksLeft(me), ...moreSwings(me)].join(" or ") + "), or end your turn."
      : "Done? End your turn so the next player goes.";
    $("combat-end-turn").classList.add("is-next");
  } else if (attackFlow.step === "ready" && actionSpent(me)) {
    // Back on a fresh Attack card with the action already used.
    step = 3;
    const bonus = [...bonusAttacksLeft(me), ...moreSwings(me)];
    text = "You've used your action this turn. " + (bonus.length ? "You still have a bonus action (" + bonus.join(" or ") + "), or e" : "E") + "nd your turn so the next player goes.";
    $("combat-end-turn").classList.add("is-next");
  } else {
    step = 1;
    const middle = attackFlow.step === "waiting" ? "Your roll went to the DM. Waiting for the call: hit or miss."
      : attackFlow.step === "rolled" ? "Roll damage and send it. The DM checks whether it hits."
      : attackFlow.step === "hit" ? "It hit: roll damage."
      : "Pick a weapon or spell and who you're attacking" + (realDice() ? ", then tap Roll to hit" : ": one tap rolls it") + ". Doing something else? Write it on the Scene tab, then end your turn.";
    // Name the options on the card, so Reckless or a maneuver isn't missed.
    const sheet = sheets[partyName(me)];
    const current = attacksFor(me)[attackFlow.index];
    const offered = attackFlow.step === "ready" && current && !current.save && !current.auto
      ? (sheet?.attackOptions ?? []).filter(option => optionFits(option, current) && !option.rage && !(option.needsBloodied && !attackFlow.options.has(option.name) && !isBloodied(me))) : [];
    const on = offered.filter(option => attackFlow.options.has(option.name)).map(option => baseName(option.name));
    const off = offered.filter(option => !attackFlow.options.has(option.name)).map(option => option.name);
    text = middle + (off.length ? " Options on the card: " + off.join(", ") + "." : "") + (on.length ? " On: " + on.join(", ") + "." : "");
    label = "⚔️ Go to the Attack card";
    guideAction = toAttack;
    // Weapon and target already picked: the turn starts on one tap, from here.
    const go = attackFlow.step === "ready" && attackFlow.character === me && $("attack-steps").querySelector("[data-fast]");
    if (go && current && !current.slot && !current.spends) {
      const aim = $("attack-target").value;
      if (aim) {
        label = "⚡ Attack " + aim + " with " + current.name.replace(/ ?\(.*?\)/g, "");
        guideAction = () => { scrollToCard($("attack-target").closest("label")); $("attack-steps").querySelector("[data-fast]")?.click(); };
      }
    }
  }
  guide.replaceChildren(...GUIDE_STEPS.map((name, index) => {
    const item = document.createElement("li");
    item.className = index < step ? "is-done" : index === step && (myTurn || !rolled) ? "is-now" : "";
    item.textContent = name;
    return item;
  }));
  guide.hidden = false;
  hint.textContent = text;
  hint.hidden = !text;
  go.textContent = label;
  go.hidden = !guideAction;
}
$("guide-go").onclick = () => guideAction?.();

// The DM's side of the loop on the same tab: whose turn it is and, on an
// enemy's turn, that enemy's attacks right here (no hop to the DM tab).
let dmTurnKey = "";
let dmTurnStart = 0;
const DM_TURN_KEY = () => "dnd-dm-turn-start:" + room;
function drawDmTurn(current, order) {
  const box = $("dm-turn");
  if (!isHost || !state?.combat || ended) { box.hidden = true; dmTurnKey = ""; return; }
  box.hidden = false;
  const enemy = current?.kind === "enemy" && encounterLoaded ? enemies.find(entry => "en:" + entry.id === current.key) : null;
  const key = !current ? "start:" + order.filter(entry => entry.kind === "pc" && entry.initiative === null).length
    : enemy ? "en:" + enemy.id + ":" + enemy.hp + ":" + (enemy.conditions ?? []).join(",") + ":" + state.combat.round
    : current.key + ":" + state.combat.round;
  const newest = Math.max(0, ...(state.actions ?? []).map(action => Number(action.id) || 0));
  if (key !== dmTurnKey) {
    // Story lines after this are this turn's. The mark is kept on the device,
    // so a reload mid-turn still counts what was already done this turn.
    const saved = String(storage.get(DM_TURN_KEY()) ?? "").split("|");
    dmTurnStart = saved[0] === key && Number(saved[1]) <= newest ? Number(saved[1]) : newest;
    storage.set(DM_TURN_KEY(), key + "|" + dmTurnStart);
  }
  const playerTurn = current && current.kind === "pc";
  if (key === dmTurnKey && !playerTurn) return; // keep rolled attacks on screen between polls
  dmTurnKey = key;
  const title = document.createElement("h3");
  title.className = "display xs";
  const note = document.createElement("p");
  note.className = "fineprint";
  if (!current) {
    const waiting = order.filter(entry => entry.kind === "pc" && entry.initiative === null).map(entry => entry.name.replace(/^The /, ""));
    title.textContent = "Start the fight";
    note.textContent = (waiting.length ? "Still rolling initiative: " + waiting.join(", ") + ". You can type theirs in the order below. " : "Everyone has rolled. ")
      + "Tap Next turn to start round 1.";
    box.replaceChildren(title, note);
  } else if (enemy) {
    title.textContent = "🗡️ " + enemy.name + "'s turn";
    note.textContent = "Pick who it attacks and tap an attack: the app checks AC and offers the damage. Then narrate it and tap Next turn.";
    const card = enemyCard(enemy);
    // Removing an enemy stays on the DM tab, not one stray tap away mid-turn.
    for (const button of card.querySelectorAll("button")) if (button.textContent === "Remove") button.hidden = true;
    box.replaceChildren(title, note, card);
  } else if (current.kind === "enemy") {
    title.textContent = current.name + "'s turn";
    note.textContent = "Its stat card is on the DM tab.";
    box.replaceChildren(title, note);
  } else {
    title.textContent = current.name.replace(/^The /, "") + "'s turn";
    // What they've done this turn, from their story lines: attacks rolled
    // and turn features used, so the DM doesn't lose count.
    const lines = (state.actions ?? []).filter(action => Number(action.id) > dmTurnStart && action.name === current.name).map(action => String(action.text));
    const attacks = lines.filter(text => /^🎯 attacks |^🎯 missed |^🎯 hit .*critical/u.test(text)).length;
    const features = lines.filter(text => /^(⚡|✨|😤 starts)/u.test(text)).map(text => text.replace(/^\S+ (uses |starts )?/u, "").replace(/[:(].*$/, "").trim());
    const tally = document.createElement("p");
    tally.className = "turn-tally";
    tally.textContent = (attacks ? attacks + " attack" + (attacks === 1 ? "" : "s") + " so far" : "No attacks yet") + (features.length ? " · " + features.join(", ") : "");
    note.textContent = "Their to-hit rolls come to you to call hit or miss, then their damage to apply. When they tap End my turn the next turn starts by itself; or tap Next turn.";
    box.replaceChildren(title, tally, note);
  }
}

// ── Reactions: one per round, back at the start of your turn. An enemy
// pulling back out of melee offers an opportunity attack to anyone whose
// reaction is ready. ──
const REACTION = index => "dnd-reaction:" + room + ":" + index;
const reactionUsed = index => storage.get(REACTION(index)) === "1";
function setReaction(index, used) {
  storage.set(REACTION(index), used ? "1" : "0");
  drawReaction();
}
function drawReaction() {
  const me = myIndex();
  const shown = Boolean(state?.combat) && me !== null && !isSittingOut(state.combat, me);
  $("reaction-chip").hidden = !shown;
  if (!shown) { $("oa-prompt").hidden = true; return; }
  const used = reactionUsed(me);
  $("reaction-chip").setAttribute("aria-pressed", String(used));
  $("reaction-chip").textContent = used ? "⚡ Reaction: used (back on your turn)" : "⚡ Reaction: ready";
}
$("reaction-chip").onclick = () => { const me = myIndex(); if (me !== null) setReaction(me, !reactionUsed(me)); };
let opportunitySeen = null;
let opportunityTarget = null;
function checkOpportunities(fresh) {
  if (!Array.isArray(fresh.scenes)) return;
  const newest = Math.max(0, ...fresh.scenes.map(scene => Number(scene.id) || 0));
  if (opportunitySeen === null) { opportunitySeen = newest; return; }
  const offer = fresh.scenes.filter(scene => Number(scene.id) > opportunitySeen).map(scene => opportunityFrom(scene.text)).filter(Boolean).at(-1);
  opportunitySeen = Math.max(opportunitySeen, newest);
  const me = myIndex();
  if (!offer || !fresh.combat || me === null || reactionUsed(me) || isSittingOut(fresh.combat, me) || (hpRecord(me)?.hp ?? 1) <= 0) return;
  opportunityTarget = offer;
  reactionAsk = null;
  $("oa-go").textContent = "Opportunity attack";
  $("oa-skip").textContent = "Skip";
  $("oa-text").textContent = "⚡ " + offer + " pulls back out of melee: opportunity attack? (uses your reaction)";
  $("oa-prompt").hidden = false;
  alertMe("roll", "Opportunity attack on " + offer + "?");
  if (currentTab !== "combat") $("tab-combat").classList.add("has-news");
}
// An enemy's hit that a reaction on this character's sheet could change
// (Shield, Uncanny Dodge): the DM's phone asks with the character's own line;
// this phone offers it, and the answer goes back the same way. A reaction
// already used answers no at once, so the DM isn't kept waiting.
let reactionSeen = null;
let reactionAsk = null;
function checkReactionAsks(fresh) {
  if (!Array.isArray(fresh.actions)) return;
  const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
  if (reactionSeen === null) { reactionSeen = newest; return; }
  const me = myIndex();
  const mine = me === null ? [] : fresh.actions.filter(action => Number(action.id) > reactionSeen && action.name === partyName(me));
  reactionSeen = Math.max(reactionSeen, newest);
  const ask = mine.map(action => reactionAskFrom(action.text)).filter(Boolean).at(-1);
  if (!ask || !fresh.combat || isSittingOut(fresh.combat, me)) return;
  if (reactionUsed(me) || (hpRecord(me)?.hp ?? 1) <= 0) {
    tellTable(me, reactionDeclinedText(ask.id, "reaction already used"));
    return;
  }
  reactionAsk = ask;
  opportunityTarget = null;
  $("oa-text").textContent = "⚡ " + ask.source + " hits you (" + ask.total + " vs AC " + ask.ac + "). "
    + (ask.name === "Shield" ? "Cast Shield? +5 AC makes it miss (your reaction and a 1st-level slot)."
      : ask.name === "Counter" ? "Counter? Roll " + COUNTER_DIE + ": " + COUNTER_NEEDS + " or higher negates it (your reaction)." : "Use Uncanny Dodge? Half damage (your reaction).");
  $("oa-go").textContent = "Use " + ask.name;
  $("oa-skip").textContent = "Take the hit";
  $("oa-prompt").hidden = false;
  alertMe("roll", ask.source + " hits you. Use " + ask.name + "?");
  if (currentTab !== "combat") $("tab-combat").classList.add("has-news");
}
// On the DM's phone: a player's answer settles their open hit.
let reactionAnswerSeen = null;
function settleReactionAnswers(fresh) {
  if (!Array.isArray(fresh.actions)) return;
  // While the server runs the fight, it settles the answer from the shared
  // record; this screen leaves the answers unread until it drives again.
  if (!apDrives()) return;
  const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
  if (reactionAnswerSeen === null) { reactionAnswerSeen = newest; return; }
  const fresher = fresh.actions.filter(action => Number(action.id) > reactionAnswerSeen).sort((a, b) => Number(a.id) - Number(b.id));
  reactionAnswerSeen = Math.max(reactionAnswerSeen, newest);
  for (const action of fresher) {
    const answer = reactionAnswer(action.text);
    if (!answer) continue;
    // One the server already settled never lands again here.
    if (usedNow()?.settled?.includes(String(answer.id))) continue;
    // Every hit the ask covers: Shield's +5 AC holds for the rest of that turn.
    for (const ruling of openRulings().filter(entry => entry.ask === answer.id)) {
      const option = answer.used ? ruling.options.findIndex(entry => entry.reaction === answer.name) : 0;
      if (option >= 0) resolveRuling(ruling.id, option);
    }
  }
}
$("oa-go").onclick = () => {
  const me = myIndex();
  if (reactionAsk && me !== null) {
    const ask = reactionAsk;
    reactionAsk = null;
    $("oa-prompt").hidden = true;
    setReaction(me, true);
    if (ask.name === "Counter") {
      // The roll decides: high enough and the hit is negated, else it lands.
      openDice(COUNTER_DIE, "Counter (" + COUNTER_NEEDS + "+ negates the hit)", total => {
        dice.onResult = null;
        const worked = total >= COUNTER_NEEDS;
        tellTable(me, worked ? reactionUsedText("Counter", ask.id) : reactionDeclinedText(ask.id, "Counter rolled " + total));
        $("notice").textContent = worked ? "⚡ Counter: " + total + ". The hit is negated!" : "⚡ Counter: " + total + ", not enough. The hit lands.";
        setTimeout(closeDice, 1200);
      });
      return;
    }
    tellTable(me, reactionUsedText(ask.name, ask.id));
    $("notice").textContent = ask.name === "Shield" ? "🛡️ Shield: +5 AC until your next turn. Mark a 1st-level slot as used on your Sheet." : "⚡ Uncanny Dodge: the damage is halved.";
    return;
  }
  if (me === null || !opportunityTarget) { $("oa-prompt").hidden = true; return; }
  // The opportunity attack is a fresh attack: a finished one on the card is
  // cleared, and an unfinished one is finished first (the reaction waits).
  if (attackFlow.character === me && attackFlow.step !== "ready") {
    if (!attackFinished()) {
      showTab("combat");
      $("combat-status").textContent = "Finish the attack on the card first, then take the opportunity attack.";
      scrollToCard($("attack-card"));
      return;
    }
    resetAttack();
  }
  $("oa-prompt").hidden = true;
  setReaction(me, true);
  showTab("combat");
  drawAttack();
  const select = $("attack-target");
  if ([...select.options].some(option => option.value === opportunityTarget)) select.value = opportunityTarget;
  $("combat-status").textContent = "Opportunity attack on " + opportunityTarget + ": one melee attack, then back to the fight.";
  scrollToCard($("attack-card"));
};
$("oa-skip").onclick = () => {
  $("oa-prompt").hidden = true;
  const me = myIndex();
  if (reactionAsk && me !== null) tellTable(me, reactionDeclinedText(reactionAsk.id));
  reactionAsk = null;
};

// ── The battle map: a 12 × 8 grid of 5-ft squares on every phone and the TV.
// Tap a token, then a square. Players move their own character; the host
// moves anyone. An enemy's Melee / Near / Far follows the map (the host's
// phone keeps it in the enemy's conditions, so the tracker, Claude and the
// TV agree). Null tokens: the store isn't there (migration 0027). ──
let mapTokens = {};
let mapTerrain = cleanTerrain({});
let mapLights = {}; // who carries a light, for weather and night on the map
// What everyone sees on the map (weather and night, when the host switched
// them on under the journal's sky): kept on mapTerrain.sight, worked out
// again whenever the map, the sky or the table changes, and never saved.
function refreshSight() {
  mapTerrain = withSight(mapTerrain, state, isHost && !boardMode ? enemies : state?.combat?.enemies ?? [], cleanSky(journal?.sky), mapLights);
}
// Who this player's character sees, and who sees it, decides advantage on the
// attack card: a torch lit, a step taken or a new place redraws a card that's
// still waiting to roll.
let seenKey = "";
function redrawSeen() {
  const me = partyName(Number($("character").value));
  const key = !mapTerrain.sight ? "" : JSON.stringify([me, (state?.combat?.enemies ?? []).map(enemy => {
    const edge = sightEdge({ tokens: mapTokens, terrain: mapTerrain }, "pc:" + me, "en:" + enemy.id);
    return [enemy.id, edge.unseen, edge.blind];
  })]);
  if (key === seenKey) return;
  seenKey = key;
  if (attackFlow.step === "ready") drawAttack();
}
let mapArea = { id: "", origin: null, target: null }; // the area being shown on this phone
// 💥 The picked area attack on this phone's map (blastOf in gamenight.js), and
// the last one anyone sent, lit up on every map for a few seconds.
const noBlast = () => ({ key: "", me: null, blast: null, from: null, target: null, aiming: false, fresh: false, caught: "" });
let blastAim = noBlast();
let blastDrawn = "";
let blastFlash = null;
let blastFlashTimer = 0;
let blastSeen = null;
const BLAST_SHOWS = 8000;
const SCULPTED = /^(Fireball|Lightning Bolt|Cone of Cold|Burning Hands|Flame Strike|Shatter)$/;
let mapAt = 0;
let mapMissing = false;
let mapReadFor = null; // the fight whose map this screen has read (see callFight)
let mapPick = null;
async function loadMap(force = false) {
  if (!backend.map || !state?.combat || mapMissing) return;
  if (!force && Date.now() - mapAt < 2500) return;
  mapAt = Date.now();
  try {
    const data = await backend.map(room);
    if (data === null) { mapMissing = true; drawMap(); return; }
    mapTokens = cleanMap(data);
    if (!Object.keys(mapTokens).length) forgetFog(); // a new fight starts in the dark again
    // Not over an edit still on its way to the table (newest wins).
    if (terrainSaved >= terrainEdit) mapTerrain = cleanTerrain(data._terrain);
    if (!lightBusy) mapLights = cleanLights(data._lights);
  } catch { return; }
  mapReadFor = callFight(state);
  refreshSight();
  if (isHost && !boardMode) {
    // Tokens of enemies removed from the fight, or characters sitting out,
    // come off the map so they don't hold a square.
    const here = new Set(mapPieces().map(piece => piece.key));
    for (const key of Object.keys(mapTokens).filter(key => !here.has(key))) {
      mapTokens = { ...mapTokens };
      delete mapTokens[key];
      backend.moveToken(room, key, null, null).catch(() => {});
    }
    // Enemies that joined the fight later (reinforcements) step onto the map.
    if (Object.keys(mapTokens).length && mapPieces().some(piece => piece.kind === "en" && piece.status !== "down" && !mapTokens[piece.key])) placeEveryone(true);
    zonesFromMap();
  }
  drawMap();
  if (boardMode) drawBoardMap();
}
const tokenLabel = name => {
  const number = String(name).match(/\s(\d+)$/)?.[1];
  return number ? initials(String(name).replace(/\s\d+$/, "")).slice(0, 1) + number : initials(String(name));
};
// Everyone who can stand on the map: the party (not those sitting out) and
// the enemies the table can see.
function mapPieces() {
  const combat = state?.combat;
  if (!combat) return [];
  const party = (state.party ?? []).map((member, index) => {
    const record = hpRecord(index);
    const status = record && record.hp <= 0 ? "down" : record?.max && record.hp <= record.max / 2 ? "bloodied" : "ok";
    return { key: "pc:" + member.name, name: member.name, kind: "pc", index, status };
  }).filter(piece => !isSittingOut(combat, piece.index));
  const foes = (combat.enemies ?? []).map(enemy => ({ key: "en:" + enemy.id, name: enemy.name, kind: "en", id: enemy.id, status: enemy.status }));
  return [...party, ...foes];
}
const canMoveToken = piece => Boolean(piece) && !ended && (isHost || (piece.kind === "pc" && piece.index === myIndex()));
// Only tokens of who's in the fight now: a removed enemy or a character
// sitting out never hides or blocks a square.
const visibleTokens = (pieces = mapPieces()) => Object.fromEntries(pieces.filter(piece => mapTokens[piece.key]).map(piece => [piece.key, mapTokens[piece.key]]));
// How far a token can go this turn: its speed (the sheet's, or the enemy's),
// around walls, through difficult terrain at double cost, never through an
// opponent's square. Returns { walk, dash } Maps of reachable squares.
function tokenReach(piece, pieces, shown) {
  const start = mapTokens[piece.key];
  if (!start) return null;
  const speed = piece.kind === "pc"
    ? Number.parseInt(combatStats(sheets[piece.name])?.find(stat => stat.label === "Speed")?.value ?? "", 10) || 30
    : Number(enemies.find(enemy => enemy.id === piece.id)?.speed) || 30;
  const spots = kind => pieces.filter(other => other.key !== piece.key && shown[other.key] && (other.kind === kind) && other.status !== "down").map(other => shown[other.key]);
  const opponents = spots(piece.kind === "pc" ? "en" : "pc");
  const friends = spots(piece.kind);
  const ground = { walls: mapTerrain.walls, difficult: mapTerrain.difficult, blocked: opponents, occupied: friends };
  return { speed, walk: reachable(start, speed, ground), dash: reachable(start, speed * 2, ground) };
}
// Fog of war (the host turns it on in the room's settings): the TV and the
// players see only the squares the party can see now, squares they've seen
// earlier in this fight dimmed, and no enemy outside their sight. The host's
// phone shows everything, with the hidden squares shaded. What's been seen is
// kept per screen until the map is cleared for a new fight.
const FOG_SEEN = () => "dnd-fog-seen:" + room;
let fogSeen = null;
let fogFight = "";
// Which fight this is, the same on every screen: its enemies' ids (each new
// encounter rolls new ones). What's been seen belongs to one fight only.
const fightKey = () => (state?.combat?.enemies ?? []).map(enemy => String(enemy.id)).sort().join("|");
function fogView(pieces) {
  if (!mapTerrain.fog) return mapTerrain.sight ? sightView(pieces) : null;
  const shown = visibleTokens(pieces);
  // With nobody standing to look (not placed yet, or all down) the party sees
  // nothing new, but the fog stays: no enemy shows itself.
  const eyes = pieces.filter(piece => piece.kind === "pc" && piece.status !== "down" && shown[piece.key]).map(piece => shown[piece.key]);
  const inView = eyes.length ? visibleSquares(eyes, mapTerrain.walls) : new Set();
  const tiers = mapTerrain.sight ? sightView(pieces).tiers : null;
  const now = tiers ? new Set([...inView].filter(key => tiers.get(key) > 0)) : inView;
  const fight = fightKey();
  if (!fogSeen || fogFight !== fight) {
    let saved = null;
    try { saved = JSON.parse(storage.get(FOG_SEEN()) ?? "null"); } catch { saved = null; }
    fogSeen = new Set(saved && saved.fight === fight && Array.isArray(saved.seen) ? saved.seen : []);
    fogFight = fight;
  }
  const before = fogSeen.size;
  for (const key of now) fogSeen.add(key);
  if (fogSeen.size !== before) storage.set(FOG_SEEN(), JSON.stringify({ fight, seen: [...fogSeen] }));
  return { now, seen: fogSeen, tiers, war: true };
}
// Weather and night: how well the party sees each square, the best of
// everyone standing: 2 clearly, 1 a shape, 0 nothing. With fog of war off the
// walls hide nobody, as before, only the dark and the weather do.
function sightView(pieces) {
  const shown = visibleTokens(pieces);
  const look = sightFn({ tokens: shown, terrain: mapTerrain });
  const walls = new Set(mapTerrain.walls.map(([x, y]) => x + "," + y));
  const eyes = pieces.filter(piece => piece.kind === "pc" && piece.status !== "down" && shown[piece.key]).map(piece => piece.key);
  const tiers = new Map();
  for (let y = 0; y < MAP_ROWS; y++) for (let x = 0; x < MAP_COLS; x++) {
    tiers.set(x + "," + y, Math.max(0, ...eyes.map(key => mapTerrain.fog && !lineOfSight(shown[key], [x, y], walls) ? 0 : look(key, shown[key], [x, y]))));
  }
  return { now: new Set([...tiers].filter(([, tier]) => tier > 0).map(([key]) => key)), seen: new Set(), tiers, war: false };
}
// An enemy the party only half sees is a shape: no name, no wounds.
const SHAPE = "A shape";
const isShape = (piece, spot, fog) => piece?.kind === "en" && fog?.tiers?.get(spot.join(",")) === 1;
// Tokens without the enemies the fog hides (fog null: all of them).
const sightedTokens = (tokens, fog) => fog ? Object.fromEntries(Object.entries(tokens).filter(([key, spot]) => !key.startsWith("en:") || fog.now.has(spot.join(",")))) : tokens;
function forgetFog() {
  if (!fogSeen?.size && !storage.get(FOG_SEEN())) return;
  fogSeen = null;
  storage.set(FOG_SEEN(), "null");
}
function mapCells(pieces, interactive) {
  const byKey = new Map(pieces.map(piece => [piece.key, piece]));
  const fog = fogView(pieces);
  // Only the host's own phone sees past the fog.
  const hiding = Boolean(fog) && !(interactive && isHost);
  const shown = sightedTokens(visibleTokens(pieces), hiding ? fog : null);
  const picked = interactive && mapPick && mapTokens[mapPick] ? mapTokens[mapPick] : null;
  const pickedPiece = picked ? pieces.find(piece => piece.key === mapPick) : null;
  const reach = interactive && pickedPiece && !mapArea.id ? tokenReach(pickedPiece, pieces, shown) : null;
  const area = AREAS.find(entry => entry.id === mapArea.id);
  const hit = area && mapArea.target ? new Set(areaSquares(area, mapArea.origin, mapArea.target).map(([x, y]) => x + "," + y)) : new Set();
  const shot = interactive && blastAim.target && !mapArea.id && blastShown() ? { blast: blastAim.blast, from: blastAim.from, target: blastAim.target } : blastFlash;
  const blasted = new Set(shot ? blastSquares(shot.blast, shot.from, shot.target, mapTerrain.walls).map(([x, y]) => x + "," + y) : []);
  const walls = new Set(mapTerrain.walls.map(([x, y]) => x + "," + y));
  const rough = new Set(mapTerrain.difficult.map(([x, y]) => x + "," + y));
  const lights = mapTerrain.sight ? lightOn({ tokens: visibleTokens(pieces), terrain: mapTerrain }) : null;
  const carried = mapTerrain.sight ? litTokens(mapTerrain.sight) : {};
  const cells = [];
  for (let y = 0; y < MAP_ROWS; y++) for (let x = 0; x < MAP_COLS; x++) {
    const cell = element(interactive ? "button" : "div", "map-cell");
    cell.dataset.x = String(x);
    cell.dataset.y = String(y);
    if (interactive) cell.type = "button";
    const spotKey = x + "," + y;
    const unseen = Boolean(fog) && !fog.now.has(spotKey);
    if (unseen) cell.classList.add(!fog.war ? "is-dark" : !hiding ? "is-fog-dm" : fog.seen.has(spotKey) ? "is-remembered" : "is-fog");
    if (fog?.tiers && (!unseen || !fog.war)) {
      const light = mapTerrain.sight.dark ? lights.lightAt([x, y]) : 0;
      if (!unseen && fog.tiers.get(spotKey) === 1) cell.classList.add("is-dim");
      else if (!unseen && light) cell.classList.add("is-lit", ...(light === 2 ? ["is-bright"] : []));
      if (mapTerrain.sight.caps && !mapTerrain.sight.dark) cell.classList.add("is-murk");
    }
    if (walls.has(spotKey)) cell.classList.add("is-wall");
    else if (rough.has(spotKey)) cell.classList.add("is-difficult");
    const hazard = !walls.has(spotKey) && !(hiding && fog.war && !fog.now.has(spotKey) && !fog.seen.has(spotKey)) ? hazardAt(mapTerrain.hazards, x, y) : "";
    if (hazard) {
      cell.classList.add("is-hazard", "is-hazard-" + hazard);
      const mark = element("span", "map-hazard", hazardIcon(hazard));
      mark.setAttribute("aria-hidden", "true");
      cell.append(mark);
      cell.title = hazard[0].toUpperCase() + hazard.slice(1);
    }
    if (interactive && hit.has(spotKey)) cell.classList.add("is-area");
    // Never over a square still in the fog: the gaps would draw its walls.
    if (blasted.has(spotKey) && !(hiding && fog.war && unseen)) {
      cell.classList.add("is-area", "is-blast");
      if (!shot.blast.spares && (state.party ?? []).some(member => (mapTokens["pc:" + member.name] ?? []).join(",") === spotKey && !(shot.blast.self && shot.target.join(",") === spotKey))) cell.classList.add("is-friendly");
    }
    if (interactive && mapArea.origin && mapArea.origin[0] === x && mapArea.origin[1] === y && area?.shape !== "radius") cell.classList.add("is-origin");
    const key = tokenAt(shown, x, y);
    const piece = key ? byKey.get(key) : null;
    if (piece && hiding && isShape(piece, [x, y], fog)) {
      cell.append(element("span", "map-token is-en is-shape", "?"));
      cell.title = SHAPE + (mapTerrain.sight.dark ? " in the dark" : " in the " + mapTerrain.sight.weather);
      if (picked && key !== mapPick) cell.append(element("span", "map-feet", String(mapFeet(picked, [x, y]))));
    } else if (piece) {
      const mine = interactive && piece.kind === "pc" && piece.index === myIndex();
      const token = element("span", "map-token is-" + piece.kind + " is-" + piece.status + (mine ? " is-mine" : "") + (key === mapPick ? " is-picked" : ""), tokenLabel(piece.name));
      cell.title = piece.name + (piece.status === "down" ? " (down)" : piece.status === "bloodied" ? " (bloodied)" : "") + (hazard ? ", standing in " + hazard : "");
      cell.append(token);
      if (unseen && fog.tiers && piece.kind === "en") { token.classList.add("is-unseen"); cell.title += " (the party can't see it)"; }
      if (carried[key] && piece.status !== "down") {
        const torch = element("span", "map-torch", LIGHTS[carried[key]].icon);
        torch.setAttribute("aria-hidden", "true");
        cell.append(torch);
        cell.title += ", carrying a " + LIGHTS[carried[key]].name.toLowerCase();
      }
      if (picked && key !== mapPick) cell.append(element("span", "map-feet", String(mapFeet(picked, [x, y]))));
    } else if (reach?.walk.has(spotKey)) cell.classList.add("is-reach");
    else if (reach?.dash.has(spotKey)) cell.classList.add("is-dash");
    else if (picked && !mapArea.id) cell.classList.add("is-target");
    cells.push(cell);
  }
  return cells;
}
// The grid's picture (an https link the host set), on the phone and the TV.
function mapImage(container) {
  const url = mapTerrain.image;
  container.classList.toggle("has-image", Boolean(url));
  const css = url ? "url(" + JSON.stringify(url) + ")" : "";
  if (container.style.backgroundImage !== css) container.style.backgroundImage = css;
}
// Shown while it's being aimed, once it's aimed, and an aura on its owner's turn.
const blastShown = () => blastAim.aiming || !(blastAim.blast.self && blastAim.blast.shape === "radius") || state?.combat?.turn === "pc:" + blastAim.me;
// Who the picked attack would catch: { foes, friends } by name, or null when it isn't aimed.
function blastCaught() {
  const { blast, from, target, me } = blastAim;
  if (!blast || !target) return null;
  const squares = new Set(blastSquares(blast, from, target, mapTerrain.walls).map(([x, y]) => x + "," + y));
  const pieces = mapPieces();
  const fog = isHost ? null : fogView(pieces);
  const shown = sightedTokens(visibleTokens(pieces), fog);
  return blastVictims(blast, pieces.filter(piece => shown[piece.key] && squares.has(shown[piece.key].join(",")) && !isShape(piece, shown[piece.key], fog)), me);
}
// From the attack card: which blast goes with the picked attack, and the
// enemies in it ticked, until the player ticks or unticks one by hand.
function syncBlast(me, attack, names) {
  const blast = attack && !mapMissing ? blastOf(attack, (lookupRule(attack.name)?.meta ?? "") + " " + (lookupRule(attack.name)?.text ?? "")) : null;
  const key = blast ? me + ":" + attack.name : "";
  if (blastAim.key !== key) blastAim = { ...noBlast(), key, me, blast };
  // An evoker shapes the blast around their friends.
  if (blast && SCULPTED.test(blast.name)) blast.sculpts = sheetNames(state.party[me]?.moves).has("sculpt spells");
  if (blast?.self) {
    const mine = mapTokens["pc:" + partyName(me)] ?? null;
    blastAim.from = mine;
    if (blast.shape === "radius" || !mine) blastAim.target = mine;
  }
  const caught = blastCaught();
  blastAim.caught = JSON.stringify(caught);
  if (caught && !attackFlow.sent.length && (blastAim.fresh || (attackFlow.step === "ready" && !attackFlow.areaManual))) {
    attackFlow.area = new Set(caught.foes.filter(name => names.includes(name)));
    attackFlow.areaSeeded = true;
  }
  blastAim.fresh = false;
  const drawn = JSON.stringify([key, blastAim.from, blastAim.target, blastAim.aiming, state?.combat?.turn]);
  if (drawn !== blastDrawn) { blastDrawn = drawn; drawMap(); }
  return caught;
}
function aimBlast() {
  Object.assign(blastAim, { aiming: true });
  mapArea = { id: "", origin: null, target: null };
  $("map-area").value = "";
  $("map-brush").value = "";
  mapPick = null;
  drawMap();
  scrollToCard($("map-card"));
}
$("map-aim-done").onclick = () => {
  blastAim.aiming = false;
  drawAttack();
  drawMap();
  scrollToCard($("attack-steps"));
};
// Someone sent an area attack: every map, the TV's too, lights it up.
function checkBlasts(fresh) {
  if (!Array.isArray(fresh.actions)) return;
  const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
  const line = blastSeen === null ? null : fresh.actions.filter(action => Number(action.id) > blastSeen).map(action => parseBlast(action.text)).filter(Boolean).at(-1);
  blastSeen = Math.max(blastSeen ?? 0, newest);
  if (!line || !fresh.combat) return;
  blastFlash = line;
  const redraw = () => { if (boardMode) drawBoardMap(); else drawMap(); };
  redraw();
  clearTimeout(blastFlashTimer);
  blastFlashTimer = setTimeout(() => { blastFlash = null; redraw(); }, BLAST_SHOWS);
}
// Who an area covers right now, by name.
function areaCaught() {
  const area = AREAS.find(entry => entry.id === mapArea.id);
  if (!area || !mapArea.target) return [];
  const squares = new Set(areaSquares(area, mapArea.origin, mapArea.target).map(([x, y]) => x + "," + y));
  // Under fog a player's phone names only the enemies the party can see.
  const pieces = mapPieces();
  const fog = isHost ? null : fogView(pieces);
  const shown = sightedTokens(visibleTokens(pieces), fog);
  return pieces.filter(piece => shown[piece.key] && squares.has(shown[piece.key].join(",")) && piece.status !== "down")
    .map(piece => isShape(piece, shown[piece.key], fog) ? "a shape in the dark" : piece.name.replace(/^The /, ""));
}
function drawMap() {
  const combat = state?.combat;
  const card = $("map-card");
  if (!combat) forgetFog(); // the fight is over: the next one starts in the dark
  card.hidden = !combat || boardMode || !backend.map || mapMissing;
  if (card.hidden) { mapPick = null; return; }
  const pieces = mapPieces();
  if (mapPick && !pieces.some(piece => piece.key === mapPick)) mapPick = null;
  redrawSeen();
  renderInto($("battle-map"), mapCells(pieces, true));
  mapImage($("battle-map"));
  $("map-terrain").hidden = !isHost;
  $("map-fog").checked = mapTerrain.fog;
  drawMapSight(pieces);
  const unplaced = pieces.filter(piece => !mapTokens[piece.key] && piece.status !== "down" && (isHost || canMoveToken(piece)));
  $("map-tray").hidden = !unplaced.length;
  renderInto($("map-tray"), unplaced.map(piece => {
    const chip = element("button", "chip" + (piece.key === mapPick ? " is-picked" : ""), "＋ " + piece.name.replace(/^The /, ""));
    chip.type = "button";
    chip.dataset.key = piece.key;
    return chip;
  }));
  $("map-host").hidden = !isHost;
  const picked = pieces.find(piece => piece.key === mapPick);
  const area = AREAS.find(entry => entry.id === mapArea.id);
  const caught = areaCaught();
  $("map-area-tell").hidden = !caught.length;
  $("map-aim-done").hidden = !blastAim.aiming;
  if (blastAim.aiming) {
    const inside = blastCaught();
    setText("map-aim-done", "✓ Done: back to " + blastAim.blast.name);
    setText("map-status", "🎯 " + blastAim.blast.name + ", " + blastLabel(blastAim.blast) + ": " + (!inside ? (blastAim.blast.shape === "radius" ? "tap where it lands." : "tap the way it points.")
      : "catches " + (inside.foes.join(", ") || "no enemy") + (inside.friends.length ? (blastAim.blast.sculpts ? ". 🛡️ Spares " : ". ⚠️ And ") + inside.friends.map(name => name.replace(/^The /, "")).join(", ") : "") + ". Tap again to move it."));
  }
  else if (isHost && $("map-brush").value) setText("map-status", "Painting " + { wall: "walls", difficult: "difficult terrain", erase: "nothing (erasing)", "hazard-fire": "fire (tap again to put it out)", "hazard-acid": "acid (tap again to clear it)", "hazard-poison": "poison (tap again to clear it)", "hazard-spikes": "spikes (tap again to clear them)" }[$("map-brush").value] + ": tap squares. Turn the brush off to move tokens.");
  else if (area) setText("map-status", !mapArea.target
    ? (area.shape === "radius" ? "📐 " + area.label + ": tap where it's centred." : mapArea.origin ? "📐 " + area.label + ": now tap the direction it points." : "📐 " + area.label + ": tap where it starts (the caster), then the direction. Or pick a token first.")
    : "📐 " + area.label + (caught.length ? " catches " + caught.join(", ") + "." : " catches nobody.") + " Tap again to move it.");
  else if (picked) {
    const reach = tokenReach(picked, pieces, visibleTokens(pieces));
    setText("map-status", "Moving " + picked.name.replace(/^The /, "") + ": tap a square." + (reach ? " Speed " + reach.speed + " ft: bright squares are a move, faint ones a Dash." : "") + " Numbers are feet away.");
  }
  else if (!Object.keys(mapTokens).length) setText("map-status", isHost ? "Nobody's on the map yet: Place everyone, or tap a name below and then a square." : "The DM hasn't set up the map yet.");
  else setText("map-status", "Tap " + (isHost ? "a token" : "your token") + ", then a square to move it.");
  // Someone stepped in or out of the picked attack's blast: tick them again.
  if (blastAim.blast && attackFlow.step === "ready" && ((blastAim.blast.self && String(mapTokens["pc:" + partyName(blastAim.me)] ?? "") !== String(blastAim.from ?? "")) || JSON.stringify(blastCaught()) !== blastAim.caught)) drawAttack();
}
// Weather and night under the map: what it does to everyone's eyes, the
// light this player carries (the host: the character they picked), and where
// the host says the fight is.
let lightBusy = false;
function drawMapSight(pieces) {
  const on = Boolean(cleanSky(journal?.sky)?.sight);
  const sight = mapTerrain.sight ?? null;
  const mine = pieces.find(piece => piece.kind === "pc" && piece.index === myIndex()) ?? null;
  const who = isHost ? pieces.find(piece => piece.kind === "pc" && piece.key === mapPick) ?? mine : mine;
  const eyes = who && sight ? Number(sight.eyes[who.key]) || 0 : 0;
  $("map-sight").hidden = !sight;
  setText("map-sight", sight ? sightLabel(sight) + ". " + sightNotes(sight).join(" ") + (eyes && sight.dark ? " " + (who === mine && !isHost ? "You have" : who.name.replace(/^The /, "") + " has") + " darkvision, " + eyes + " ft." : "") : "");
  $("map-place-row").hidden = !on || !isHost;
  if (document.activeElement !== $("map-place")) $("map-place").value = mapTerrain.place ?? "";
  const box = $("map-light");
  box.hidden = !on || !who || !backend.carryLight || ended || !(sight?.dark || mapLights[who.key]);
  if (box.hidden) { box.dataset.key = ""; return; }
  const has = mapLights[who.key] ?? "";
  const names = sheetNames(state.party[who.index]?.moves);
  const text = String(state.party[who.index]?.moves ?? "");
  // A torch is anyone's; a lantern or the Light cantrip only when the sheet has one.
  const choices = Object.entries(LIGHTS).filter(([id]) => id === "torch" || id === has || (id === "lantern" ? /\blantern\b/i.test(text) : names.has("light")));
  const key = JSON.stringify([who.key, has, sight?.doused ?? false, choices.map(([id]) => id), lightBusy]);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const chip = (id, label) => {
    const button = element("button", "chip" + (has === id ? " is-on" : ""), label);
    button.type = "button";
    button.disabled = lightBusy;
    button.setAttribute("aria-pressed", String(has === id));
    button.onclick = () => carryLight(who.key, id);
    return button;
  };
  box.replaceChildren(element("span", "", (who === mine && !isHost ? "Your light" : who.name.replace(/^The /, "") + "'s light") + ":"), chip("", "None"),
    ...choices.map(([id, light]) => chip(id, light.icon + " " + light.name + (sight?.doused && light.flame ? " (rained out)" : ""))));
}
async function carryLight(key, light) {
  if (lightBusy || (mapLights[key] ?? "") === light) return;
  const before = mapLights;
  lightBusy = true;
  mapLights = cleanLights({ ...mapLights, [key]: light });
  refreshSight();
  drawMap();
  try { await backend.carryLight(room, key, light); }
  catch (error) { mapLights = before; setText("map-status", "The light didn't catch: " + error.message); }
  finally { lightBusy = false; refreshSight(); drawMap(); }
}
$("map-place").append(...MAP_PLACES.map(place => new Option(place.icon + " " + place.name, place.id)));
$("map-place").onchange = () => saveTerrain({ ...mapTerrain, place: $("map-place").value });
// The TV marks a token that just moved (an enemy closing in, someone
// repositioning) with a short pulse, so the room sees the fight shift.
let boardTokensSeen = null;
function drawBoardMap() {
  const show = Boolean(state?.combat) && Object.keys(mapTokens).length > 0;
  $("board-map").hidden = !show;
  const sight = show ? mapTerrain.sight ?? null : null;
  $("board-sight").hidden = !sight;
  if (sight) $("board-sky").hidden = true;
  setText("board-sight", sight ? sightLabel(sight) + ". " + sightNotes(sight).join(" ") : "");
  // A fight that just opened in the dark or bad weather gets its card, once
  // everyone is on the map (the place is set by then).
  if (show && board.sightDue && Date.now() >= board.sightDue) {
    board.sightDue = 0;
    const card = fightSkyCard(sight, sightNotes(sight));
    if (card) boardShow({ type: "chapter", kicker: card.icon, title: card.title, line: card.line, sky: true });
  }
  if (show) {
    $("board-zones").hidden = true;
    renderInto($("board-map"), mapCells(mapPieces(), false));
    mapImage($("board-map"));
    if (boardTokensSeen && !reduceMotion()) {
      const trails = [];
      for (const [key, [x, y]] of Object.entries(mapTokens)) {
        const was = boardTokensSeen[key];
        if (!was || (was[0] === x && was[1] === y)) continue;
        const token = $("board-map").querySelector('.map-cell[data-x="' + x + '"][data-y="' + y + '"] .map-token');
        if (!token) continue; // out of sight in the fog
        token.classList.add("is-moved");
        // A dotted trail from where it stood, only if the party can see that
        // square now (not hidden, not just remembered from earlier: Codex #231).
        const from = $("board-map").querySelector('.map-cell[data-x="' + was[0] + '"][data-y="' + was[1] + '"]');
        if (!from || from.classList.contains("is-fog") || from.classList.contains("is-remembered")) continue;
        trails.push([was, [x, y], key.startsWith("pc:") ? "pc" : "en"]);
      }
      if (trails.length) {
        const svg = svgNode("svg", { viewBox: "0 0 " + MAP_COLS + " " + MAP_ROWS, preserveAspectRatio: "none", class: "map-trails", "aria-hidden": "true" });
        for (const [[x1, y1], [x2, y2], kind] of trails) svg.append(svgNode("line", { x1: x1 + .5, y1: y1 + .5, x2: x2 + .5, y2: y2 + .5, class: "map-trail is-" + kind, "vector-effect": "non-scaling-stroke" }));
        $("board-map").append(svg);
        setTimeout(() => svg.remove(), 4000);
      }
    }
  }
  boardTokensSeen = show ? { ...mapTokens } : null;
}
// The AI DM's battlemap line ("move Goblin 1 to C4; difficult D5"): enemies
// move, and the ground changes on a map the AI drew (never the host's own).
function aiDmMapChanges(text) {
  const plan = turnMapPlan({ tokens: visibleTokens(), terrain: mapTerrain }, enemies, text);
  if (!plan) return;
  if (plan.terrain) saveTerrain(plan.terrain);
  for (const [key, x, y] of plan.moves) moveToken(key, [x, y]);
  aiDmLog("🗺️ The DM changed the battle map" + (plan.moves.length ? ": moved " + plan.moves.length + (plan.moves.length === 1 ? " enemy" : " enemies") : "") + (plan.terrain ? (plan.moves.length ? " and the ground" : ": the ground") : "") + ".");
}
async function moveToken(key, spot, { disengage = false } = {}) {
  const before = mapTokens[key];
  mapTokens = { ...mapTokens };
  if (spot) mapTokens[key] = spot; else delete mapTokens[key];
  drawMap();
  try {
    await backend.moveToken(room, key, spot?.[0] ?? null, spot?.[1] ?? null);
    if (isHost) zonesFromMap(key.startsWith("en:") && !disengage ? key.slice(3) : null);
  } catch (error) {
    mapTokens = { ...mapTokens };
    if (before) mapTokens[key] = before; else delete mapTokens[key];
    setText("map-status", error.message);
    drawMap();
  }
}
// On the host's phone: each enemy's Melee / Near / Far from where it stands.
// moved: the enemy the host just moved; leaving melee then calls for
// opportunity attacks, as moving it on the card does.
function zonesFromMap(moved = null) {
  const party = mapPieces().filter(piece => piece.kind === "pc" && piece.status !== "down" && mapTokens[piece.key]).map(piece => mapTokens[piece.key]);
  let changed = false;
  const left = [];
  enemies = enemies.map(enemy => {
    const zone = zoneFromMap(mapTokens["en:" + enemy.id], party);
    if (!zone || zone === zoneOf(enemy)) return enemy;
    if (enemy.id === moved && zoneOf(enemy) === "Melee" && enemy.hp > 0) left.push(enemy.name);
    changed = true;
    return { ...enemy, conditions: withZone(enemy.conditions, zone) };
  });
  if (!changed) return;
  saveEncounter();
  drawEncounter();
  if (state?.combat) for (const name of left) backend.postScene(room, OPPORTUNITY(name)).then(() => sync()).catch(() => {});
}
let placing = false;
async function placeEveryone(enemiesOnly = false) {
  if (placing) return;
  placing = true;
  try {
    await placeAll(enemiesOnly);
  } finally {
    placing = false;
  }
}
async function placeAll(enemiesOnly) {
  const pieces = mapPieces().filter(piece => piece.status !== "down" && (!enemiesOnly || piece.kind === "en"));
  const zones = new Map(enemies.map(enemy => ["en:" + enemy.id, zoneOf(enemy)]));
  // Walls count as taken, so nobody is placed inside one.
  const taken = { ...visibleTokens(), ...Object.fromEntries(mapTerrain.walls.map((spot, i) => ["wall:" + i, spot])) };
  const moves = mapSetup(taken, pieces.filter(piece => piece.kind === "pc").map(piece => piece.key),
    pieces.filter(piece => piece.kind === "en").map(piece => [piece.key, zones.get(piece.key) ?? "Melee"]));
  for (const [key, x, y] of moves) mapTokens = { ...mapTokens, [key]: [x, y] };
  drawMap();
  for (const [key, x, y] of moves) await backend.moveToken(room, key, x, y).catch(error => setText("map-status", error.message));
  if (moves.length) zonesFromMap();
}
// A new fight's map from the AI DM's layout: its walls and difficult
// terrain (unless the host painted this room's layout themselves) and
// everyone on their starting squares, in one write. False when the DM drew
// nothing or the map can't be read, so the usual placing runs instead.
let aiDmLayout = null;
async function layOutFight(rawLayout) {
  const layout = cleanLayout(rawLayout);
  if ((layoutEmpty(layout) && layout.place === undefined) || !backend.map) return false;
  const data = await backend.map(room);
  if (data === null) return false;
  const terrain = layoutTerrain(data._terrain, layout);
  const walls = (terrain ?? cleanTerrain(data._terrain)).walls;
  const pieces = mapPieces().filter(piece => piece.status !== "down");
  const zones = new Map(enemies.map(enemy => ["en:" + enemy.id, zoneOf(enemy)]));
  const moves = layoutMoves(walls, layout, pieces.filter(piece => piece.kind === "pc").map(piece => piece.key),
    pieces.filter(piece => piece.kind === "en").map(piece => ({ key: piece.key, name: piece.name, zone: zones.get(piece.key) ?? "Melee" })));
  const tokens = Object.fromEntries(moves.map(([key, x, y]) => [key, [x, y]]));
  if (backend.mapLayout) await backend.mapLayout(room, terrain, tokens);
  else {
    if (terrain) await backend.saveTerrain(room, terrain);
    for (const [key, x, y] of moves) await backend.moveToken(room, key, x, y);
  }
  if (terrain) { mapTerrain = terrain; terrainSaved = ++terrainEdit; }
  refreshSight();
  mapTokens = { ...mapTokens, ...tokens };
  drawMap();
  if (moves.length) zonesFromMap();
  aiDmLog("🗺️ " + (terrain?.ai ? "Laid out the battle map." : "Placed everyone (your painted layout stays)."));
  return true;
}

// The host paints the room: a wall, difficult terrain, or nothing.
// Edits are numbered: a poll never replaces the layout while a newer edit is
// unsaved, and each save sends the layout as it was for its own edit.
let terrainEdit = 0;
let terrainSaved = 0;
let terrainTimer = 0;
function paintSquare(spot, brush) {
  const same = ([x, y]) => x === spot[0] && y === spot[1];
  const hazard = brush.startsWith("hazard-") ? brush.slice(7) : "";
  // A hazard goes on top of the ground (fire on rough ground), never on a
  // wall; painting one doesn't make the AI DM's room the host's own.
  if (hazard) {
    if (mapTerrain.walls.some(same)) return;
    const hazards = mapTerrain.hazards.filter(square => !same(square));
    if (hazardAt(mapTerrain.hazards, ...spot) !== hazard) hazards.push([...spot, hazard]);
    saveTerrain({ ...mapTerrain, hazards });
    return;
  }
  const walls = mapTerrain.walls.filter(square => !same(square));
  const difficult = mapTerrain.difficult.filter(square => !same(square));
  const hazards = mapTerrain.hazards.filter(square => !same(square) || brush === "difficult");
  if (brush === "wall") walls.push(spot);
  if (brush === "difficult") difficult.push(spot);
  saveTerrain({ ...mapTerrain, walls, difficult, hazards, ai: false }); // the host's own layout from now on
}
function saveTerrain(next) {
  mapTerrain = cleanTerrain(next);
  refreshSight();
  const edit = ++terrainEdit;
  drawMap();
  clearTimeout(terrainTimer);
  terrainTimer = setTimeout(async () => {
    const layout = cleanTerrain(mapTerrain); // this edit's layout (and any before it)
    try { await backend.saveTerrain(room, layout); }
    catch (error) { setText("map-status", error.message); }
    finally { terrainSaved = Math.max(terrainSaved, edit); }
  }, 600);
}
$("battle-map").onclick = event => {
  const cell = event.target.closest(".map-cell");
  if (!cell) return;
  const spot = [Number(cell.dataset.x), Number(cell.dataset.y)];
  if (blastAim.aiming) {
    if (blastAim.blast.shape === "radius" && mapTerrain.walls.some(([x, y]) => x === spot[0] && y === spot[1])) { setText("map-status", "That square is a wall."); return; }
    if (blastAim.blast.shape !== "radius" && blastAim.from?.join() === spot.join()) return;
    Object.assign(blastAim, { target: spot, fresh: true });
    attackFlow.areaManual = false;
    drawAttack();
    drawMap();
    return;
  }
  if (isHost && $("map-brush").value) { paintSquare(spot, $("map-brush").value); return; }
  const area = AREAS.find(entry => entry.id === mapArea.id);
  if (area) {
    if (area.shape === "radius") mapArea = { ...mapArea, origin: null, target: spot };
    else if (mapArea.origin && !mapArea.target) mapArea = { ...mapArea, target: spot };
    else {
      const from = mapPick && mapTokens[mapPick];
      mapArea = from ? { ...mapArea, origin: from, target: spot } : { ...mapArea, origin: spot, target: null };
    }
    drawMap();
    return;
  }
  const pieces = mapPieces();
  const fog = isHost ? null : fogView(pieces);
  const key = tokenAt(sightedTokens(visibleTokens(pieces), fog), ...spot);
  if (key) {
    const piece = pieces.find(entry => entry.key === key);
    if (key === mapPick) mapPick = null;
    else if (canMoveToken(piece)) mapPick = key;
    else if (piece && mapPick && mapTokens[mapPick]) setText("map-status", (isShape(piece, spot, fog) ? "The shape" : piece.name.replace(/^The /, "")) + " is " + mapFeet(mapTokens[mapPick], spot) + " ft away.");
    drawMap();
    return;
  }
  if (!mapPick) return;
  if (mapTerrain.walls.some(([x, y]) => x === spot[0] && y === spot[1])) { setText("map-status", "That square is a wall."); return; }
  const moving = mapPick;
  mapPick = null;
  moveToken(moving, spot);
};
$("map-tray").onclick = event => {
  const chip = event.target.closest("button[data-key]");
  if (!chip) return;
  mapPick = mapPick === chip.dataset.key ? null : chip.dataset.key;
  drawMap();
};
$("map-setup").onclick = () => placeEveryone();
$("map-area").append(...AREAS.map(area => new Option(area.label, area.id)));
$("map-area").onchange = () => {
  blastAim.aiming = false;
  mapArea = { id: $("map-area").value, origin: null, target: null };
  drawMap();
};
let areaTold = { line: "", at: 0 };
$("map-area-tell").onclick = () => {
  const area = AREAS.find(entry => entry.id === mapArea.id);
  const caught = areaCaught();
  if (!area || !caught.length) return;
  // Only a ruler: the spell an area is named after isn't being cast.
  const line = "📐 " + area.label.replace(/ \(.*\)$/, "") + " catches " + caught.join(", ");
  if (areaTold.line === line && Date.now() - areaTold.at < 10000) return; // a second tap
  areaTold = { line, at: Date.now() };
  if (isHost) backend.postScene(room, line).then(() => sync()).catch(error => setText("map-status", error.message));
  else if (myIndex() !== null) tellTable(myIndex(), line);
  setText("map-status", "Told the table: " + caught.join(", ") + ".");
};
$("map-brush").onchange = () => { blastAim.aiming = false; mapPick = null; drawMap(); };
$("map-fog").onchange = () => saveTerrain({ ...mapTerrain, fog: $("map-fog").checked });
$("map-image-set").onclick = () => {
  const url = $("map-image").value.trim();
  if (url && !/^https:\/\/\S+$/.test(url)) { setText("map-status", "Use an https:// link to a picture."); return; }
  saveTerrain({ ...mapTerrain, image: url });
};
$("map-clear").onclick = async () => {
  if (!confirmTap($("map-clear"), "Tap again to clear the map")) return;
  try {
    await backend.resetMap(room);
    mapTokens = {};
    mapPick = null;
    drawMap();
  } catch (error) { setText("map-status", error.message); }
};

// ── The journal: open quests and the people the party has met ──
// On every phone (Scene tab); the host adds, ticks off and removes entries,
// and the AI DM adds them as the story goes. Kept between sessions like party
// HP. null until loaded, or when the store isn't there (migration 0025).
let journal = null;
let journalAt = 0;
// True once this phone has read the journal (gifts to the stronghold wait
// for it, so the chest they go into is the saved one).
let journalLoaded = false;
async function loadJournal() {
  if (!backend.journal || Date.now() - journalAt < 3000) return;
  journalAt = Date.now();
  try {
    const data = await backend.journal(room);
    journal = data === null ? null : cleanJournal(data);
    journalLoaded = true;
  } catch { /* keep what this phone has */ }
  skyMoved();
  drawJournal();
  if (boardMode) { drawBoardClocks(); drawBoardFactions(); drawBoardWorld(); drawBoardStronghold(); drawBoardHall(); drawBoardSky(); drawBoardNemesis(); }
  if (boardMode && board.show?.type === "chapter") drawBoardChapterAtlas(board.show);
}
// The sky counts in a fight (weather and night): a change redraws the map.
let skyWas = "";
function skyMoved() {
  const now = JSON.stringify(cleanSky(journal?.sky));
  if (now === skyWas) return;
  skyWas = now;
  if (!state?.combat) return;
  refreshSight();
  if (boardMode) drawBoardMap(); else { drawMap(); drawAttack(); }
}
// The TV reads the journal too, for the clocks (every 15 seconds while shown).
setInterval(() => { if (!document.hidden && state && (boardMode || Date.now() - journalAt >= 30000)) loadJournal(); }, 15000);
async function saveJournal(next) {
  journal = cleanJournal(next);
  skyMoved();
  drawJournal();
  try {
    await backend.saveJournal(room, journal);
    $("journal-status").textContent = "";
  } catch (error) {
    $("journal-status").textContent = "Couldn't save the journal: " + error.message;
  }
}
function drawJournal() {
  drawChapterPlaces();
  if (lastTimeShown?.room === room && !$("last-time").hidden) fillLastTime();
  if (state) drawPicture();
  const empty = !journal || (!journal.quests.length && !journal.npcs.length && !journal.nemesis && !journal.clocks?.length && !journal.factions?.length && !journal.places?.length && !journal.stronghold && !journal.hall && !journal.sky);
  $("journal").hidden = !journal || (empty && !isHost) || ended;
  if ($("journal").hidden) return;
  $("journal-quest-form").hidden = !isHost;
  $("journal-npc-form").hidden = !isHost;
  const remove = (label, onclick) => {
    const button = element("button", "quiet journal-x", "✕");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.onclick = event => { if (confirmTap(event.currentTarget, "Remove?")) onclick(); };
    return button;
  };
  const quests = [...journal.quests.filter(quest => !quest.done), ...journal.quests.filter(quest => quest.done)];
  $("journal-quests").replaceChildren(...(quests.length ? quests.map(quest => {
    const item = element("li", quest.done ? "is-done" : "");
    const text = element("span", "", (quest.done ? "✅ " : "◻️ ") + quest.title + (quest.note ? " · " + quest.note : ""));
    item.append(text);
    if (isHost) {
      const toggle = element("button", "quiet", quest.done ? "Reopen" : "Done");
      toggle.type = "button";
      toggle.onclick = () => saveJournal({ ...journal, quests: journal.quests.map(entry => entry.id === quest.id ? { ...entry, done: !entry.done } : entry) });
      item.append(toggle, remove("Remove " + quest.title, () => saveJournal({ ...journal, quests: journal.quests.filter(entry => entry.id !== quest.id) })));
    }
    return item;
  }) : [element("li", "fineprint", "No quests yet.")]));
  $("journal-npcs").replaceChildren(...(journal.npcs.length ? journal.npcs.map(npc => {
    const item = element("li", "");
    item.append(element("span", "", npc.name + (npc.note ? ": " + npc.note : "") + (npc.where ? " · 📍 " + npc.where : "")));
    if (isHost) item.append(remove("Remove " + npc.name, () => saveJournal({ ...journal, npcs: journal.npcs.filter(entry => entry.id !== npc.id) })));
    return item;
  }) : [element("li", "fineprint", "Nobody yet.")]));
  drawNemesis(remove);
  drawClocks();
  drawFactions();
  drawPlaces();
  drawStronghold();
  drawHall();
  drawSky();
}
// ── Sky over the table: the host picks the hour and the weather in the
// journal; everyone sees the label, the TV paints it, the AI DM reads it. ──
function drawSky() {
  const sky = cleanSky(journal?.sky);
  $("journal-sky-box").hidden = !sky && !isHost;
  drawPicturePick();
  $("journal-sky-label").textContent = sky ? skyLabel(sky) : "No sky set: the TV shows the table as usual.";
  $("journal-sight-row").hidden = !isHost;
  $("journal-sight").checked = Boolean(sky?.sight);
  const picker = $("journal-sky-pick");
  picker.hidden = !isHost || ended;
  if (picker.hidden) return;
  const row = (label, options, key) => {
    const group = element("div", "sky-row");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    group.append(...options.map(option => {
      const on = sky?.[key] === option.id;
      const chip = element("button", "chip" + (on ? " is-on" : ""), option.icon + " " + option.name);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(on));
      chip.onclick = () => saveJournal({ ...journal, sky: { time: "day", weather: "clear", ...journal?.sky, [key]: option.id } });
      return chip;
    }));
    return group;
  };
  const parts = [row("Time of day", SKY_TIMES, "time"), row("Weather", SKY_WEATHER, "weather")];
  if (sky) {
    const clear = element("button", "quiet", "Clear the sky");
    clear.type = "button";
    clear.onclick = () => { const { sky: _gone, ...rest } = journal; const place = cleanPicture(_gone); saveJournal({ ...rest, ...(place ? { sky: { place } } : {}) }); };
    parts.push(clear);
  }
  picker.replaceChildren(...parts);
}
$("journal-sight").onchange = () => {
  const { sight: _was, ...sky } = { time: "day", weather: "clear", ...journal?.sky };
  saveJournal({ ...journal, sky: { ...sky, ...($("journal-sight").checked ? { sight: true } : {}) } });
};
// 🎨 The picture behind the story (src/backdrops.js): it follows the story's
// words and the journal's hour, on the TV and across the scene card on each
// phone. The host can pick one, or none, in the journal.
function placeTexts() {
  const mine = boardMode ? "" : partyName(Number($("character").value)) ?? "";
  return (state?.scenes ?? []).filter(scene => boardMode ? !sceneAudience(scene.text) : isHost || sceneIsFor(scene, mine)).map(sceneText);
}
function pictureNow() {
  const picked = cleanPicture(journal?.sky);
  if (ended || picked === "off") return null;
  const story = storyPlace(placeTexts(), cleanPlaces(journal?.places).filter(place => place.shown)); // a hidden pin gives nothing away
  const kind = Object.hasOwn(BACKDROPS, picked ?? "") ? picked : story.kind;
  return kind ? { kind, time: isInside(kind) ? "" : cleanSky(journal?.sky)?.time ?? story.time ?? "dusk" } : null;
}
// Four layers, far to near. A new place fades in over the old one.
function paintPicture(box, picture) {
  const key = picture ? picture.kind + ":" + picture.time + ":" + room : "";
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const old = [...box.children];
  if (!picture) { box.hidden = true; box.replaceChildren(); return; }
  const set = element("div", "place-set");
  set.append(...backdropLayers(picture.kind, { time: picture.time, seed: room }).map((svg, at) => {
    const layer = new Image();
    layer.alt = "";
    layer.decoding = "async";
    layer.className = "place-layer is-" + at;
    layer.src = "data:image/svg+xml," + encodeURIComponent(svg);
    return layer;
  }));
  box.hidden = false;
  box.append(set);
  setTimeout(() => old.forEach(child => child.remove()), 2600);
}
// The layers drift on the TV. A screen too slow to move them smoothly (some
// TV browsers) gets the same picture, still.
function steadyPicture(box) {
  if (box.dataset.paced || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  box.dataset.paced = "1";
  let frames = 0, from = 0;
  const tick = now => {
    from ||= now;
    frames++;
    if (now - from < 3000) return requestAnimationFrame(tick);
    if (!document.hidden) box.classList.toggle("is-still", frames < 66);
  };
  setTimeout(() => requestAnimationFrame(tick), 4000);
}
function drawPicture() {
  const picture = pictureNow();
  document.body.classList.toggle("has-place", boardMode && Boolean(picture));
  paintPicture($(boardMode ? "board-place" : "scene-art"), picture);
  if (boardMode && picture) steadyPicture($("board-place"));
}
function drawPicturePick() {
  const pick = $("journal-picture");
  $("journal-picture-row").hidden = !isHost || ended;
  if (!pick.options.length) pick.append(new Option("Follow the story", ""), ...Object.entries(BACKDROPS).map(([id, name]) => new Option(name, id)), new Option("No picture", "off"));
  pick.value = cleanPicture(journal?.sky) ?? "";
}
$("journal-picture").onchange = () => {
  const { place: _was, ...sky } = journal?.sky ?? {};
  const place = $("journal-picture").value;
  const { sky: _gone, ...rest } = journal ?? {};
  saveJournal({ ...rest, ...(place || Object.keys(sky).length ? { sky: { ...sky, ...(place ? { place } : {}) } } : {}) });
};
function drawBoardSky() {
  const sky = ended ? null : cleanSky(journal?.sky);
  // The time of day moving on gets a title card ("Night falls"); the board's
  // first look at the sky doesn't.
  const turned = skyChapter(board.skyTime, sky?.time ?? null);
  if (turned && board.skyTime !== undefined) boardShow({ type: "chapter", kicker: SKY_TIMES.find(time => time.id === turned.time)?.icon ?? "", title: turned.title, line: skyLabel(sky), sky: true });
  board.skyTime = sky?.time ?? null;
  if (sky) { document.body.dataset.skyTime = sky.time; document.body.dataset.skyWeather = sky.weather; }
  else { delete document.body.dataset.skyTime; delete document.body.dataset.skyWeather; }
  const line = $("board-sky");
  line.hidden = !sky || !$("board-sight").hidden; // in a fight the map says it
  line.textContent = sky ? skyLabel(sky) : "";
  drawPicture();
}
// ── Clocks in the journal: everyone sees the pies; the host ticks them by
// hand, adds one or clears one. The AI DM ticks them on its turns. ──
const clockPie = clock => {
  const pie = element("i", "clock-pie" + (clock.kind === "progress" ? " is-progress" : ""));
  pie.style.setProperty("--size", String(clock.size));
  pie.style.setProperty("--filled", String(clock.filled));
  pie.setAttribute("aria-hidden", "true");
  return pie;
};
function drawClocks() {
  const clocks = cleanClocks(journal?.clocks);
  $("journal-clocks-box").hidden = !clocks.length && !isHost;
  $("journal-clock-form").hidden = !isHost || clocks.length >= CLOCKS_MAX;
  if (!clocks.length) {
    $("journal-clocks").replaceChildren(element("li", "fineprint", "No clocks running."));
    return;
  }
  const tick = (clock, by) => saveJournal({ ...journal, clocks: mergeClocks(journal.clocks, [{ name: clock.name, tick: by }]).clocks });
  $("journal-clocks").replaceChildren(...clocks.map(clock => {
    const item = element("li", clockFull(clock) ? "is-full" : "");
    item.append(clockPie(clock), element("span", "", clockLabel(clock) + (clockFull(clock) ? (clock.kind === "progress" ? " · done!" : " · it happens!") : "")));
    if (isHost) {
      const button = (text, label, onclick) => {
        const node = element("button", "secondary", text);
        node.type = "button";
        node.setAttribute("aria-label", label);
        node.onclick = onclick;
        return node;
      };
      item.append(button("−", "Take a segment off " + clock.name, () => tick(clock, -1)),
        button("+", "Fill a segment of " + clock.name, () => tick(clock, 1)),
        button("✕", "Clear " + clock.name, () => saveJournal({ ...journal, clocks: journal.clocks.filter(other => other.id !== clock.id) })));
    }
    return item;
  }));
}
$("journal-clock-form").onsubmit = event => {
  event.preventDefault();
  const name = $("journal-clock-name").value.trim();
  if (!name || !journal) return;
  $("journal-clock-name").value = "";
  saveJournal({ ...journal, clocks: mergeClocks(journal.clocks, [{ name, size: Number($("journal-clock-size").value), kind: $("journal-clock-kind").value, tick: 0 }]).clocks });
};
// The TV: the clocks under the story; a tick makes its pie pulse.
let boardClocksSeen = null;
function drawBoardClocks() {
  const list = $("board-clocks");
  const clocks = ended ? [] : cleanClocks(journal?.clocks);
  list.hidden = !clocks.length;
  const before = boardClocksSeen ?? new Map();
  const now = new Map(clocks.map(clock => [clock.id, clock.filled]));
  const key = clocks.map(clock => clock.id + ":" + clock.filled + "/" + clock.size + clock.name).join("|");
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  list.replaceChildren(...clocks.map(clock => {
    const item = element("li", [clockFull(clock) ? "is-full" : "", clock.kind === "progress" ? "is-progress" : "",
      boardClocksSeen && before.get(clock.id) !== clock.filled ? "is-ticked" : ""].filter(Boolean).join(" "));
    item.append(clockPie(clock), element("span", "", clock.name + " · " + clock.filled + "/" + clock.size));
    return item;
  }));
  boardClocksSeen = now;
}
// ── Faction standing in the journal: everyone sees where the party stands
// with each group and which favors that has unlocked; a player calls one in
// from here (a story post the AI DM answers, once a session per favor). The
// host nudges standing by hand, adds a faction or removes one. The AI DM
// starts factions and moves standing on its turns. ──
let favorBusy = false;
const standingMeter = faction => {
  const meter = element("span", "standing-meter" + (faction.standing < 0 ? " is-down" : faction.standing > 0 ? " is-up" : ""));
  meter.setAttribute("aria-hidden", "true");
  for (let at = STANDING_MIN; at <= STANDING_MAX; at++) {
    const lit = at !== 0 && (faction.standing > 0 ? at > 0 && at <= faction.standing : at < 0 && at >= faction.standing);
    meter.append(element("i", [at === 0 ? "is-zero" : "", lit ? "is-lit" : ""].filter(Boolean).join(" ")));
  }
  return meter;
};
function drawFactions() {
  const factions = cleanFactions(journal?.factions);
  $("journal-factions-box").hidden = !factions.length && !isHost;
  $("journal-faction-form").hidden = !isHost || factions.length >= FACTIONS_MAX;
  if (!factions.length) {
    $("journal-factions").replaceChildren(element("li", "fineprint", "No factions yet. Deal with a guild, a temple or a gang and they'll remember you."));
    return;
  }
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  const canCall = Boolean(me) && votePlay() && playsHere() && !ended;
  const button = (text, label, onclick, kind = "secondary") => {
    const node = element("button", kind, text);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.onclick = onclick;
    return node;
  };
  const nudge = (faction, by) => saveJournal({ ...journal, factions: mergeFactions(journal.factions, [{ name: faction.name, shift: by }]).factions });
  $("journal-factions").replaceChildren(...factions.map(faction => {
    const item = element("li", "faction");
    const head = element("div", "faction-head");
    head.append(element("strong", "", faction.name), standingMeter(faction), element("span", "faction-word", standingWord(faction.standing)));
    if (isHost) head.append(button("−", "Lower standing with " + faction.name, () => nudge(faction, -1)),
      button("+", "Raise standing with " + faction.name, () => nudge(faction, 1)),
      button("✕", "Remove " + faction.name, event => { if (confirmTap(event.currentTarget, "Remove?")) saveJournal({ ...journal, factions: journal.factions.filter(other => other.id !== faction.id) }); }));
    item.append(head);
    if (faction.note) item.append(element("p", "fineprint", faction.note));
    const open = unlockedFavors(faction).map(favor => favor.tier);
    const favors = FAVOR_TIERS.filter(tier => faction.perks[tier]).map((tier, at) => {
      const row = element("li", open.includes(tier) ? "is-open" : "is-locked");
      const used = open.includes(tier) && favorUsed(twistActions(), faction.name, tier, partyNames());
      row.append(element("span", "", (open.includes(tier) ? "🔓 " : "🔒 ") + tierWord(tier) + ": " + faction.perks[tier] + (used ? " · called in tonight" : "")));
      if (canCall && open.includes(tier) && !used) row.append(button("🤝 Call in", "Call in " + faction.name + "'s " + tierWord(tier) + " favor", () => callFavor(faction, tier), "secondary favor-call"));
      return row;
    });
    if (favors.length) {
      const list = element("ul", "faction-favors");
      list.append(...favors);
      item.append(list);
    }
    return item;
  }));
  setText("journal-faction-status", "");
}
async function callFavor(faction, tier) {
  const index = myIndex();
  if (favorBusy || index === null) return;
  favorBusy = true;
  try {
    await twistLoad();
    const now = cleanFactions(journal?.factions).find(each => each.id === faction.id);
    if (!now || !unlockedFavors(now).some(favor => favor.tier === tier)) {
      setText("journal-faction-status", "That favor isn't open to the party right now.");
      return;
    }
    if (favorUsed(twistActions(), now.name, tier, partyNames())) {
      setText("journal-faction-status", "The party already called that favor in this session.");
      return;
    }
    await backend.postAction(room, index, favorPost(now, tier));
    navigator.vibrate?.(25);
    statusPop("🤝 " + now.name + " will come through: " + now.perks[tier], "gold", true);
    await sync();
    await twistLoad();
  } catch (error) {
    setText("journal-faction-status", "Couldn't call in the favor: " + error.message);
  } finally {
    favorBusy = false;
    drawJournal();
  }
}
$("journal-faction-form").onsubmit = event => {
  event.preventDefault();
  const name = $("journal-faction-name").value.trim();
  if (!name || !journal) return;
  const trusted = $("journal-faction-trusted").value.trim();
  $("journal-faction-name").value = "";
  $("journal-faction-trusted").value = "";
  saveJournal({ ...journal, factions: mergeFactions(journal.factions, [{ name, shift: 0, trusted }]).factions });
};
// The TV: where the party stands with each faction, under the clocks; a change
// makes its badge pulse (gold up, red down).
let boardFactionsSeen = null;
function drawBoardFactions() {
  const list = $("board-factions");
  const factions = ended ? [] : cleanFactions(journal?.factions);
  list.hidden = !factions.length;
  const before = boardFactionsSeen ?? new Map();
  const key = factions.map(faction => faction.id + ":" + faction.standing + faction.name).join("|");
  if (list.dataset.key === key) return;
  list.dataset.key = key;
  list.replaceChildren(...factions.map(faction => {
    const was = before.get(faction.id);
    const moved = boardFactionsSeen && was !== undefined && was !== faction.standing ? (faction.standing > was ? "is-raised" : "is-lowered") : "";
    const item = element("li", moved);
    item.append(element("span", "", faction.name), standingMeter(faction), element("span", "faction-word", standingWord(faction.standing)));
    return item;
  }));
  boardFactionsSeen = new Map(factions.map(faction => [faction.id, faction.standing]));
}
// ── World map: a hand-drawn map of the places the party has been. The journal
// card lists every pin; players see the ones on the TV, the host sees them
// all and decides when each one shows (a new pin from the AI DM waits hidden).
// The host adds pins by hand or from where the journal's NPCs were met, hides
// and removes them. The TV draws the shown pins on parchment, joined in visit
// order by a dotted trail, and the newest one pulses. ──
const SVG = "http://www.w3.org/2000/svg";
const svgNode = (tag, attrs = {}, text) => {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
};
// The map itself: { places (laid out), newest (id to pulse), faded (ids drawn
// faint: hidden pins on the host's own copy) }. 160 × 100 units.
function worldMapSvg(places, { newest = "", faded = new Set(), label = "World map", here = "", focused = "" } = {}) {
  const at = place => ({ x: place.x * 1.6, y: place.y });
  const map = svgNode("svg", { viewBox: "0 0 160 100", class: "world-map", role: "img", "aria-label": label });
  const rough = "wm-rough-" + Math.random().toString(36).slice(2, 8);
  const defs = svgNode("defs");
  const filter = svgNode("filter", { id: rough });
  filter.append(svgNode("feTurbulence", { type: "fractalNoise", baseFrequency: "0.04", numOctaves: 2, seed: 7 }),
    svgNode("feDisplacementMap", { in: "SourceGraphic", scale: 2.2 }));
  defs.append(filter);
  map.append(defs);
  map.append(svgNode("rect", { x: 3, y: 3, width: 154, height: 94, rx: 3, class: "wm-paper", filter: `url(#${rough})` }));
  // Doodles: a few hills, waves and a compass, the same on every map.
  const doodles = svgNode("g", { class: "wm-doodle", filter: `url(#${rough})` });
  for (const [x, y] of [[22, 30], [118, 22], [134, 70], [52, 82]]) doodles.append(svgNode("path", { d: `M${x} ${y} l4 -5 l4 5 m-3 0 l3 -3.5 l3 3.5` }));
  for (const [x, y] of [[96, 88], [14, 60]]) doodles.append(svgNode("path", { d: `M${x} ${y} q2 -2 4 0 t4 0 t4 0` }));
  doodles.append(svgNode("path", { d: "M146 12 l0 10 M141 17 l10 0 M146 12 l-1.5 3 l3 0 z" }), svgNode("text", { x: 146, y: 10.5, class: "wm-compass" }, "N"));
  map.append(doodles);
  if (places.length > 1) {
    const points = places.map(at);
    let d = `M${points[0].x} ${points[0].y}`;
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1], to = points[index];
      const bend = (index % 2 ? 1 : -1) * 6;
      d += ` Q${(from.x + to.x) / 2 + bend} ${(from.y + to.y) / 2 - bend} ${to.x} ${to.y}`;
    }
    map.append(svgNode("path", { d, class: "wm-trail" }));
  }
  for (const place of places) {
    const { x, y } = at(place);
    const pin = svgNode("g", { class: "wm-pin" + (place.id === newest ? " is-new" : "") + (faded.has(place.id) ? " is-hidden" : "") + (place.id === here ? " is-here" : "") });
    if (place.id === here) pin.append(svgNode("circle", { cx: x, cy: y, r: 7.5, class: "wm-here" }));
    if (place.id === focused) {
      pin.classList.add("is-chapter-focus");
      pin.append(svgNode("circle", { cx: x, cy: y, r: 7.5, class: "wm-chapter-focus" }));
    }
    pin.append(svgNode("title", {}, (place.id === here ? "You are here: " : place.id === focused ? "Chapter location: " : "") + place.name + (place.line ? ": " + place.line : "")),
      svgNode("circle", { cx: x, cy: y, r: 4.6, class: "wm-dot" }),
      svgNode("text", { x, y: y + 1.7, class: "wm-icon" }, placeIcon(place.kind)),
      svgNode("text", { x, y: y + 9.5, class: "wm-name" }, place.name.length > 24 ? place.name.slice(0, 23) + "…" : place.name));
    map.append(pin);
  }
  return map;
}
let placesBusy = false;
function drawPlaces() {
  const places = cleanPlaces(journal?.places);
  const visible = isHost ? places : places.filter(place => place.shown);
  $("journal-places-box").hidden = !visible.length && !isHost;
  $("journal-place-form").hidden = !isHost || places.length >= PLACES_MAX;
  $("journal-place-suggest").hidden = !isHost || !suggestPlaces(journal).length;
  const preview = $("journal-world");
  preview.hidden = !visible.length;
  const visibleIds = new Set(visible.map(place => place.id));
  const focused = focusedChapterPin?.room === room ? visible.find(place => place.shown && place.id === focusedChapterPin.id) : null;
  if (!focused) focusedChapterPin = null;
  preview.replaceChildren(...(visible.length ? [worldMapSvg(placeLayout(places).filter(place => visibleIds.has(place.id)),
    { faded: new Set(places.filter(place => !place.shown).map(place => place.id)), focused: focused?.id,
      label: focused ? "World map. Chapter location: " + focused.name : "World map" })] : []));
  if (focused) preview.append(element("p", "chapter-map-caption", "Chapter location: " + focused.name + (focused.line ? " · " + focused.line : "")));
  if (!visible.length) {
    $("journal-places").replaceChildren(element("li", "fineprint", isHost ? "No places yet. The AI DM pins a place when the party gets somewhere that matters, and it shows on the TV at once (hide any pin here)." : "No places on the map yet."));
    return;
  }
  const save = next => saveJournal({ ...journal, places: next });
  $("journal-places").replaceChildren(...visible.map(place => {
    const item = element("li", "place" + (place.shown ? "" : " is-hidden"));
    const head = element("div", "place-head");
    head.append(element("strong", "", placeIcon(place.kind) + " " + place.name), element("span", "place-word", placeWord(place.kind) + (isHost && !place.shown ? " · not on the TV yet" : "")));
    if (isHost) {
      const toggle = element("button", place.shown ? "secondary" : "", place.shown ? "Hide" : "📺 Show on TV");
      toggle.type = "button";
      toggle.setAttribute("aria-label", (place.shown ? "Hide " : "Show ") + place.name + (place.shown ? " from the TV" : " on the TV"));
      toggle.onclick = () => save(cleanPlaces(journal.places).map(each => each.id === place.id ? { ...each, shown: !each.shown } : each));
      const remove = element("button", "secondary", "✕");
      remove.type = "button";
      remove.setAttribute("aria-label", "Remove " + place.name);
      remove.onclick = event => { if (confirmTap(event.currentTarget, "Remove?")) save(cleanPlaces(journal.places).filter(each => each.id !== place.id)); };
      head.append(toggle, remove);
    }
    item.classList.toggle("is-chapter-focus", focused?.id === place.id);
    item.append(head);
    if (place.line) item.append(element("p", "fineprint", place.line));
    return item;
  }));
}
$("journal-place-form").onsubmit = event => {
  event.preventDefault();
  const name = $("journal-place-name").value.trim();
  if (!name || !journal) return;
  const line = $("journal-place-line").value.trim();
  const kind = $("journal-place-kind").value;
  $("journal-place-name").value = "";
  $("journal-place-line").value = "";
  // A pin the host adds by hand shows on the TV straight away.
  saveJournal({ ...journal, places: mergePlaces(journal.places, [{ name, kind: PLACE_KINDS.includes(kind) ? kind : "", line, shown: true }]).places });
};
$("journal-place-suggest").onclick = async () => {
  if (placesBusy || !journal) return;
  const found = suggestPlaces(journal).map(place => ({ ...place, shown: false }));
  if (!found.length) return;
  placesBusy = true;
  try {
    await saveJournal({ ...journal, places: mergePlaces(journal.places, found).places });
    setText("journal-status", "Pinned " + found.length + (found.length === 1 ? " place" : " places") + " from where you met people. Show each one on the TV when it fits.");
  } finally { placesBusy = false; }
};
// Chapters set at a place: the pin the TV already shows whose name is in the
// chapter's title or line (chapterPlace). The newest chapter's place is where
// the table is now. The pin's own journal line is the reminder; no Claude call.
const placeReminder = place => "📍 " + placeIcon(place.kind) + " " + place.name + (place.line ? ": " + place.line : "");
let focusedChapterPin = null;
function focusChapterPin(id) {
  // Recheck the live journal at activation, even if a host has a private map
  // entry or an old button is still on screen. A jump never changes the map.
  const place = cleanPlaces(journal?.places).find(each => each.shown && each.id === id);
  if (!place || ended || boardMode || $("journal").hidden) return;
  focusedChapterPin = { room, id: place.id };
  drawPlaces();
  const map = $("journal-world");
  map.focus({ preventScroll: true });
  map.scrollIntoView({ block: "center", behavior: "auto" });
}
function setChapterMapLink(button, place) {
  button.hidden = !place?.shown || ended || boardMode;
  if (button.hidden) {
    button.removeAttribute("aria-label");
    button.onclick = null;
    return;
  }
  button.setAttribute("aria-label", "Find " + place.name + " on world map");
  button.onclick = () => focusChapterPin(place.id);
}
const CHAPTER_ETCHINGS = {
  town: "M41 47V32l9-8 9 8v15m4 0V26l14-10 14 10v21m4 0V34l9-8 9 8v13M73 47V34h8v13",
  castle: "M54 48V25h7v6h6v-6h7v8h10v-8h7v6h6v-6h7v23M75 48v-9q5-7 10 0v9",
  dungeon: "M48 48l14-19 9-2 10-13 28 34M65 48l7-13 11-5 10 18M74 48v-7q5-8 10 0v7",
  ruin: "M46 48V34h12v-6h12v8h13v-17h9v10h12v9h10v10M66 48v-8m27 8v-9M50 34h8m26-5h8",
  wild: "M60 48V34m-12 7 12-21 12 21zM82 48V29m-15 8 15-26 15 26zM104 48V35m-10 6 10-18 10 18z",
  water: "M43 47q8-6 16 0t16 0 16 0 16 0M57 39l12 6 23-1 11-8H57m21 0V15l-16 19h16m3-7 11 7H81",
  atlas: "M46 46l18-21 9 10 15-17 24 28M58 32l6 4 5-3m11-6 8 3 7-3"
};
function paintChapterPlate(plate, place) {
  const style = place?.shown && Object.hasOwn(CHAPTER_ETCHINGS, place.kind) ? place.kind : "atlas";
  if (plate.dataset.etching === style) return;
  plate.dataset.etching = style;
  const svg = svgNode("svg", { viewBox: "0 0 160 62", "aria-hidden": "true", focusable: "false" });
  svg.append(svgNode("path", { class: "chapter-etch-frame", d: "M7 30h21m104 0h21M15 26v8m130-8v8M28 50h104M38 54h84M80 5a24 24 0 1 0 0 48 24 24 0 0 0 0-48z" }),
    svgNode("path", { class: "chapter-etch-land", d: CHAPTER_ETCHINGS[style] }),
    svgNode("path", { class: "chapter-etch-frame", d: "m33 30 3-3 3 3-3 3zM121 30l3-3 3 3-3 3z" }));
  plate.replaceChildren(svg);
}
function drawSceneChapterAtlas(chapter, place) {
  const plate = $("scene-chapter-plate");
  plate.hidden = !chapter || boardMode || ended;
  $("scene-current").classList.toggle("is-chapter", !plate.hidden);
  if (!plate.hidden) paintChapterPlate(plate, place);
  setChapterMapLink($("scene-place-link"), place);
}
// The room read keeps only the newest 30 updates (worker.js, migration 0003),
// so once the chapter has scrolled out of it, the newest chapter comes from
// the whole session instead: read once a visit, while the live read has none.
const ROOM_SCENES = 30;
let chapterLog = { room: null, chapter: null, busy: false };
function chapterNow() {
  const live = latestChapter(state?.scenes);
  if (live || !state || (state.scenes?.length ?? 0) < ROOM_SCENES || !backend.sessionLog) return live;
  if (chapterLog.room === room) return chapterLog.chapter;
  if (!chapterLog.busy) {
    chapterLog.busy = true;
    const at = room;
    backend.sessionLog(at)
      .then(log => { chapterLog = { room: at, chapter: latestChapter(log?.scenes), busy: false }; },
        () => { chapterLog = { room: at, chapter: null, busy: false }; })
      .finally(() => { if (at === room && boardMode) drawBoardWorld(); });
  }
  return null;
}
const chapterHere = () => chapterPlace(chapterNow(), cleanPlaces(journal?.places));
// The story's chapter dividers (drawn before the journal may have loaded)
// fill in their place line once it has.
function drawChapterPlaces() {
  const places = cleanPlaces(journal?.places);
  for (const item of document.querySelectorAll(".story-chapter[data-chapter]")) {
    const place = chapterPlace(JSON.parse(item.dataset.chapter), places);
    const line = item.querySelector(".story-chapter-place");
    if (!line) continue;
    line.hidden = !place;
    line.textContent = place ? placeReminder(place) : "";
    paintChapterPlate(item.querySelector(".chapter-plate"), place);
    setChapterMapLink(item.querySelector(".chapter-map-link"), place);
  }
  const now = state ? parseChapter(myScene()?.text) : null;
  const place = now ? chapterPlace(now, places) : null;
  $("scene-place").hidden = !place || boardMode;
  $("scene-place").textContent = place ? placeReminder(place) : "";
  drawSceneChapterAtlas(now, place);
}
// The TV: the map of shown pins, out of a fight; a pin that just appeared pulses.
let boardWorldSeen = null;
function drawBoardWorld() {
  const box = $("board-world");
  // A fight hides the map and leaves it as it was, so nothing pulses after.
  if (ended || state?.combat) { box.hidden = true; return; }
  const places = cleanPlaces(journal?.places).filter(place => place.shown);
  box.hidden = !places.length;
  // The chapter the table is in, when it's set at a pin on the map: that pin
  // is ringed ("you are here") and its line is the one under the map.
  const here = chapterHere();
  // Every drawn field is in the key, so a new line for a known place redraws.
  const key = JSON.stringify([here?.id ?? "", ...places.map(place => [place.id, place.name, place.kind, place.line])]);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const fresh = boardWorldSeen ? places.filter(place => !boardWorldSeen.has(place.id)).map(place => place.id) : [];
  const shownIds = new Set(places.map(place => place.id));
  const laid = placeLayout(cleanPlaces(journal?.places)).filter(place => shownIds.has(place.id));
  box.replaceChildren(...(places.length ? [worldMapSvg(laid, { newest: fresh.at(-1) ?? "", here: here?.id ?? "", label: "World map: " + places.map(place => place.name).join(", ") + (here ? ". You are here: " + here.name : "") })] : []));
  const last = here ?? places.at(-1);
  if (places.length) box.append(element("p", "board-world-last" + (here ? " is-here" : ""), (here ? "📍 " : "") + placeIcon(last.kind) + " " + last.name + (last.line ? ": " + last.line : "")));
  boardWorldSeen = shownIds;
}
// ── The party's stronghold in the journal: everyone sees its rooms and the
// chest; a player puts gold in (a story line the host's phone applies) and
// calls on a built room's perk once a session; the host founds it (keep or
// tavern), builds the rooms the chest can pay for, or removes it. ──
let strongholdBusy = false;
function drawStronghold() {
  const hold = cleanStronghold(journal?.stronghold);
  $("journal-stronghold-box").hidden = !hold && !isHost;
  $("journal-stronghold-form").hidden = !isHost || Boolean(hold);
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  $("journal-stronghold-give").hidden = !hold || !me || ended;
  if (!hold) {
    $("journal-stronghold").replaceChildren(element("p", "fineprint", "No stronghold yet. Found a keep or a tavern, and the party builds it up with gold."));
    return;
  }
  const canCall = Boolean(me) && votePlay() && playsHere() && !ended;
  const head = element("div", "stronghold-head");
  head.append(element("strong", "", strongholdIcon(hold.kind) + " " + hold.name), element("span", "stronghold-chest", "💰 " + hold.chest + " gp in the chest"));
  if (isHost) {
    const remove = element("button", "secondary", "✕");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + hold.name + " and its chest");
    remove.onclick = event => { if (confirmTap(event.currentTarget, "Remove it and the chest?")) { const { stronghold, ...rest } = journal; saveJournal(rest); } };
    head.append(remove);
  }
  const list = element("ul", "stronghold-rooms");
  list.append(...strongholdRooms(hold).map(room => {
    const used = room.built && room.use && strongholdUsed(twistActions(), room.name, partyNames());
    const item = element("li", room.built ? "is-built" : room.allowed ? "is-open" : "is-locked");
    const text = element("span", "", (room.built ? "✅ " : room.allowed ? "🔨 " : "🔒 ") + room.name + (room.built ? "" : " · " + room.cost + " gp"));
    text.append(element("small", "", room.perk + (room.use ? " Once a session." : "") + (used ? " Called on tonight." : "")));
    item.append(text);
    if (isHost && room.allowed) {
      const build = element("button", room.affordable ? "" : "secondary", room.id === "claim" ? "Claim" : "Build");
      build.type = "button";
      build.disabled = !room.affordable;
      build.setAttribute("aria-label", (room.id === "claim" ? "" : "Build ") + room.name + " for " + room.cost + " gp");
      build.onclick = () => {
        const done = buildRoom(journal.stronghold, room.id);
        if (done.error) { setText("journal-stronghold-status", done.error); return; }
        saveJournal({ ...journal, stronghold: done.stronghold });
        setText("journal-stronghold-status", room.id === "claim" ? hold.name + " is the party's now." : room.name + " is built.");
      };
      item.append(build);
    }
    if (canCall && room.built && room.use && !used) {
      const call = element("button", "secondary", "🏰 Call on");
      call.type = "button";
      call.setAttribute("aria-label", "Call on the " + room.name);
      call.onclick = () => callStronghold(room);
      item.append(call);
    }
    return item;
  }));
  $("journal-stronghold").replaceChildren(head, list);
}
async function callStronghold(pick) {
  const index = myIndex();
  if (strongholdBusy || index === null) return;
  strongholdBusy = true;
  try {
    await twistLoad();
    const now = strongholdRooms(journal?.stronghold).find(each => each.id === pick.id);
    if (!now?.built) { setText("journal-stronghold-status", "That room isn't built."); return; }
    if (strongholdUsed(twistActions(), now.name, partyNames())) { setText("journal-stronghold-status", "The party already called on the " + now.name + " this session."); return; }
    await backend.postAction(room, index, strongholdPost(now));
    navigator.vibrate?.(25);
    statusPop("🏰 The " + now.name + ": " + now.perk, "gold", true);
    await sync();
    await twistLoad();
  } catch (error) {
    setText("journal-stronghold-status", "Couldn't call on it: " + error.message);
  } finally {
    strongholdBusy = false;
    drawJournal();
  }
}
$("journal-stronghold-form").onsubmit = event => {
  event.preventDefault();
  if (!journal || !isHost) return;
  const kind = STRONGHOLD_KINDS.includes($("journal-stronghold-kind").value) ? $("journal-stronghold-kind").value : "keep";
  const name = $("journal-stronghold-name").value.trim();
  $("journal-stronghold-name").value = "";
  saveJournal({ ...journal, stronghold: cleanStronghold({ name, kind, chest: 0, built: [] }) });
};
$("journal-stronghold-give").onsubmit = async event => {
  event.preventDefault();
  const gold = Math.round(Number($("journal-stronghold-gold").value) || 0);
  if (gold < 1 || !cleanStronghold(journal?.stronghold)) return;
  $("journal-stronghold-gold").value = "";
  await inventoryAsk(strongholdGift(gold));
  setText("journal-stronghold-status", $("inv-status").textContent);
};
// The TV: one line for the stronghold, under the factions; it glows when a
// room is built or gold goes in.
let boardStrongholdSeen = "";
function drawBoardStronghold() {
  const line = $("board-stronghold");
  const hold = ended ? null : cleanStronghold(journal?.stronghold);
  line.hidden = !hold;
  if (!hold) return;
  const text = strongholdLabel(hold);
  if (line.textContent === text) return;
  line.textContent = text;
  line.classList.remove("is-changed");
  if (boardStrongholdSeen) { void line.offsetWidth; line.classList.add("is-changed"); }
  boardStrongholdSeen = text;
}
// The nemesis card: who they are, how often they've escaped and what they
// remember. Players see it once there is one; the host can name one or
// retire them.
function drawNemesis(remove) {
  const nemesis = cleanNemesis(journal?.nemesis);
  $("journal-nemesis-box").hidden = !nemesis && !isHost;
  $("journal-nemesis-form").hidden = !isHost || Boolean(nemesis && !nemesis.beaten);
  if (!nemesis) {
    $("journal-nemesis").replaceChildren(element("li", "fineprint", "No nemesis yet. The AI DM picks one when a villain escapes the party, or name one here."));
    return;
  }
  const item = element("li", nemesis.beaten ? "is-done" : "");
  const text = element("span", "", (nemesis.beaten ? "☠️ " : "") + nemesis.name + (nemesis.note ? ": " + nemesis.note : "")
    + " · " + (nemesis.beaten ? "beaten for good" : "escaped " + nemesis.escapes + (nemesis.escapes === 1 ? " time" : " times")));
  for (const grudge of nemesis.grudges) text.append(element("span", "journal-nemesis-grudge", "Remembers: " + grudge));
  item.append(text);
  if (isHost) item.append(remove("Retire " + nemesis.name, () => { const { nemesis: _gone, ...rest } = journal; saveJournal(rest); }));
  $("journal-nemesis").replaceChildren(item);
}
$("journal-nemesis-form").onsubmit = event => {
  event.preventDefault();
  const name = $("journal-nemesis-name").value.trim();
  if (!name || !journal) return;
  const note = $("journal-nemesis-note").value;
  for (const id of ["journal-nemesis-name", "journal-nemesis-note"]) $(id).value = "";
  saveJournal(mergeJournal(journal, { nemesis: { name, note } }).journal);
};
// The journal reads as a journal: each "add" form waits behind one button.
for (const [id, label] of [["quest", "a quest"], ["npc", "someone they met"], ["nemesis", "a nemesis"], ["clock", "a clock"], ["faction", "a faction"], ["place", "a place"], ["stronghold", "a stronghold"]]) {
  const form = $("journal-" + id + "-form"), more = element("button", "journal-add", "+ Add " + label);
  more.type = "button";
  more.onclick = () => { form.classList.remove("is-folded"); form.querySelector("input")?.focus(); };
  form.classList.add("is-folded");
  form.after(more);
}
$("journal-quest-form").onsubmit = event => {
  event.preventDefault();
  const title = $("journal-quest").value.trim();
  if (!title || !journal) return;
  $("journal-quest").value = "";
  saveJournal(mergeJournal(journal, { quests: [{ title }] }).journal);
};
$("journal-npc-form").onsubmit = event => {
  event.preventDefault();
  const name = $("journal-npc").value.trim();
  if (!name || !journal) return;
  const entry = { name, note: $("journal-npc-note").value, where: $("journal-npc-where").value };
  for (const id of ["journal-npc", "journal-npc-note", "journal-npc-where"]) $(id).value = "";
  saveJournal(mergeJournal(journal, { npcs: [entry] }).journal);
};

// ── The host's cost card: what this table's AI has used, estimated in
// dollars from the token log (hosted only; read when the card is opened). ──
async function drawCosts() {
  if (!backend.costs || !isHost) return;
  $("costs-status").textContent = "Reading the log…";
  try {
    const costs = await backend.costs(room);
    if (costs === null) { $("costs-status").textContent = "The cost card needs supabase/migrations/0026 applied."; return; }
    const { rows, total } = costEstimate(costs);
    $("costs-list").replaceChildren(...(rows.length ? rows.map(row => element("li", "", row.label + " · " + row.calls + (row.label === "Natural voice" ? " clips" : " calls") + " · " + dollars(row.dollars))) : [element("li", "fineprint", "Nothing yet.")]));
    $("costs-total").textContent = "About " + dollars(total) + " so far";
    $("costs-status").textContent = "Updated " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ".";
  } catch (error) {
    $("costs-status").textContent = "Couldn't read the costs: " + error.message;
  }
}
$("costs").addEventListener("toggle", () => { if ($("costs").open) drawCosts(); });
$("costs-refresh").onclick = drawCosts;

// ── Effect timers: a concentration spell or Rage started in a fight posts
// "⏳ Bless (concentration): 10 rounds from round 3 · fight …"; every phone
// and the TV count it down, and the caster's phone warns a round before it
// ends. The duration comes from the rules (1 minute is 10 rounds). ──
function startEffect(index, name, concentration) {
  const combat = state?.combat;
  if (!combat || !fightTag(combat) || !name) return;
  const rounds = name === "Rage" ? 10 : effectRounds(lookupRule(name)?.meta ?? "", 10);
  tellTable(index, effectLine(name, rounds, combat.round, fightTag(combat), concentration));
}
// Each phone keeps, per table, the timer lines it has seen and the enemy ids
// of the current fight: the room read returns only the latest 40 story
// lines, and the host may remove an enemy or reroll initiative mid-fight.
// After a reload mid-fight it reads the whole session once to catch up.
const EFFECTS_KEY = () => "dnd-effects:" + room;
let effectStore = null;
function effectMemory() {
  effectStore ??= readJson(EFFECTS_KEY(), { lines: [], ids: [], round: 0 });
  return effectStore;
}
function rememberEffects(fresh) {
  const memory = effectMemory();
  const combat = fresh.combat;
  // A fight that ended, or a new one (its round went back): start over.
  if (!combat || Number(combat.round) < memory.round) Object.assign(memory, { lines: [], ids: [], round: 0 });
  memory.bless = keepBless(memory.bless, fresh.actions);
  if (!combat) { storage.set(EFFECTS_KEY(), JSON.stringify(memory)); return; }
  memory.round = Number(combat.round) || 0;
  memory.ids = [...new Set([...memory.ids, ...(combat.enemies ?? []).map(enemy => String(enemy.id ?? "").slice(0, 12)).filter(Boolean)])].slice(-60);
  const known = new Set(memory.lines.map(line => line.id));
  for (const action of [...memory.bless.filter(line => !(fresh.actions ?? []).some(action => action.id === line.id)), ...(fresh.actions ?? [])]) {
    if (!known.has(action.id) && (effectStoryLine(action.text) || parseBless(action.text))) memory.lines.push({ id: action.id, name: action.name, text: action.text });
  }
  memory.lines = memory.lines.sort((a, b) => Number(a.id) - Number(b.id)).slice(-200);
  storage.set(EFFECTS_KEY(), JSON.stringify(memory));
}
let effectsCaughtUp = false;
async function catchUpEffects() {
  // Outside a fight only a Bless matters, and only when ten minutes hold more
  // posts than the room read did.
  const missed = () => (state?.actions ?? []).length >= 40 && Date.now() - Math.min(...state.actions.map(action => Number(action.created) || 0)) < 10 * 60000;
  if (effectsCaughtUp || !backend.sessionLog || !(state?.combat || missed())) return;
  effectsCaughtUp = true;
  const log = await backend.sessionLog(room).catch(() => null);
  if (!log?.actions) return;
  rememberEffects({ combat: state.combat, actions: log.actions });
  drawEffects();
}
const effectsNow = () => activeEffects(effectMemory().lines, state?.combat, effectMemory().ids);
const effectText = effect => effect.name + (effect.name === "Bless" && blessTargets(effectMemory().lines, effect.who).length ? " on " + blessTargets(effectMemory().lines, effect.who).map(name => name.replace(/^The /, "")).join(", ") : "") + " · " + effect.who.replace(/^The /, "") + " · " + (effect.left === 1 ? "last round" : effect.left + " rounds");
const warnedEffects = new Set();
function drawEffects() {
  const effects = state?.combat ? effectsNow() : [];
  $("effect-timers").hidden = !effects.length;
  $("effect-timers").replaceChildren(...effects.map(effect => element("li", effect.left === 1 ? "is-ending" : "", "⏳ " + effectText(effect))));
  // A round's warning, once, on the caster's phone.
  const mine = myIndex() !== null ? partyName(myIndex()) : null;
  for (const effect of effects) {
    const key = fightTag(state.combat) + ":" + effect.who + ":" + effect.name + ":" + state.combat.round;
    if (effect.left === 1 && effect.who === mine && !warnedEffects.has(key)) {
      warnedEffects.add(key);
      statusPop("⏳ " + effect.name + " ends after this round", "status", true);
    }
  }
}

// ── 🙏 Bless: the caster picks who gets it; the dice tray adds the 1d4 to
// their attack rolls and saves (src/gamenight.js). ──
const BLESS_CAST = () => "dnd-bless-cast:" + room; // a cast outside a fight made on this phone: its timer starts with the fight
const blessPick = { index: null, names: new Set() };
const blessCaster = name => blessedBy(name, { effects: state?.combat ? effectsNow() : [], lines: effectMemory().lines, actions: effectMemory().bless ?? [] });
function blessingNow() {
  if (!state || !playsHere() || dice.locked || !singleD20() || !blessRoll(dice.label, $("dice-for-text").value)) return null;
  return blessCaster(selectedCharacter()?.name ?? "");
}
function drawBlessDie() {
  const caster = blessingNow();
  $("dice-bless-row").hidden = !caster;
  if (caster) setText("dice-bless-text", "🙏 Bless (" + caster.replace(/^The /, "") + "): the app adds 1d4 to this roll");
}
const blessResult = result => blessingNow() && $("dice-bless").checked ? withBless(result, roll("1d4").total) : result;
function drawBless() {
  const index = myIndex();
  const character = index === null ? null : selectedCharacter();
  const can = Boolean(character) && !ended && Boolean(backend.postAction) && Array.isArray(state?.actions) && /\bBless\b/.test(character.moves ?? "");
  $("bless-card").hidden = !can;
  if (!can) return;
  if (blessPick.index !== index) { blessPick.index = index; blessPick.names.clear(); $("bless-status").textContent = ""; }
  const sheet = sheets[character.name];
  const tracked = (sheet?.resources ?? []).some(resource => resource.slots);
  const levels = tracked ? castableLevels({ slot: 1 }, sheet, readRes(index)) : [1];
  const picked = Number($("bless-level").value);
  $("bless-level").replaceChildren(...levels.map(level => new Option(ORDINAL[level] + "-level: up to " + blessMax(level), String(level))));
  if (levels.includes(picked)) $("bless-level").value = String(picked);
  $("bless-level-row").hidden = !levels.length;
  const most = blessMax($("bless-level").value);
  for (const name of [...blessPick.names]) if (!state.party.some(member => member.name === name) || blessPick.names.size > most) blessPick.names.delete(name);
  $("bless-who").replaceChildren(...state.party.map(member => {
    const on = blessPick.names.has(member.name);
    const chip = element("button", "chip", member.name.replace(/^The /, ""));
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(on));
    chip.disabled = !on && blessPick.names.size >= most;
    chip.onclick = () => { if (on) blessPick.names.delete(member.name); else blessPick.names.add(member.name); drawBless(); };
    return chip;
  }));
  $("bless-cast").disabled = !levels.length || !blessPick.names.size;
  setText("bless-cast", levels.length ? "Cast Bless" + (blessPick.names.size ? " on " + blessPick.names.size : "") : "No spell slots left");
}
$("bless-level").onchange = drawBless;
$("bless-cast").onclick = async () => {
  const index = myIndex();
  if (index === null || !blessPick.names.size) return;
  const level = Number($("bless-level").value) || 1;
  const names = state.party.map(member => member.name).filter(name => blessPick.names.has(name));
  const sheet = sheets[partyName(index)];
  $("bless-cast").disabled = true;
  try {
    // The names first, then the timer: every phone reads them together.
    await backend.postAction(room, index, blessPost(names));
    if ((sheet?.resources ?? []).some(resource => resource.slots)) saveRes(index, spendResource(sheet, readRes(index), slotKey(level)));
    if (myIndex() === index) setCondition("Concentrating", 1);
    if (state.combat && fightTag(state.combat)) { storage.set(BLESS_CAST(), "null"); startEffect(index, "Bless", true); }
    else storage.set(BLESS_CAST(), JSON.stringify({ who: partyName(index) }));
    markTurnUse(index, "Bless", "action", true);
    blessPick.names.clear();
    $("bless-card").open = false;
    $("bless-status").textContent = "";
    statusPop("🙏 Bless is up: +1d4 on attacks and saves", "gold", true);
    await sync();
    drawHp();
    showOptions();
  } catch (error) {
    $("bless-status").textContent = error.message;
    $("bless-cast").disabled = false;
  }
};
// Bless cast just before a fight: the phone that cast it starts its timer
// when the fight does.
function carryBless() {
  const cast = readJson(BLESS_CAST(), null);
  if (!cast?.who || boardMode || !state?.combat || !fightTag(state.combat)) return;
  storage.set(BLESS_CAST(), "null");
  const index = state.party.findIndex(member => member.name === cast.who);
  if (index >= 0 && blessWaiting(effectMemory().bless).some(entry => entry.who === cast.who)) startEffect(index, "Bless", true);
}

// While you were away: a phone that missed two or more DM updates (the
// screen was off, the app closed, or this is a late joiner's first look)
// lists them, oldest first, until Got it. Only updates this character heard.
const CATCH_UP = () => "dnd-seen-scene:" + room;
function catchUp(fresh) {
  if (document.hidden) return; // a phone in a pocket: catch up when it's looked at
  const name = myIndex() !== null ? partyName(myIndex()) : null;
  const heard = (fresh.scenes ?? []).filter(scene => isHost || !name || sceneIsFor(scene, name));
  const newest = Math.max(0, ...(fresh.scenes ?? []).map(scene => Number(scene.id) || 0));
  const stored = storage.get(CATCH_UP());
  storage.set(CATCH_UP(), String(newest));
  const seen = stored === null ? null : Number(stored);
  // A first look mid-session: the story so far (up to six); otherwise what came since.
  const missed = seen === null ? heard.slice(-6) : heard.filter(scene => Number(scene.id) > seen);
  const line = scene => {
    const text = sceneText(scene);
    return element("li", "", handout(text) ? "🖼️ " + (handout(text).caption || "A picture") : text.length > 260 ? text.slice(0, 260).replace(/\s+\S*$/, "") + "…" : text);
  };
  // A card still open (not yet Got it) when the phone was put away again:
  // what came in meanwhile is added to it, never marked seen and lost. (While
  // the player is looking, new updates show as the scene as usual.)
  const awayAgain = catchUpAway;
  catchUpAway = false;
  if (!$("catch-up").hidden) {
    if (!awayAgain || !missed.length) return;
    catchUpCount += missed.length;
    $("catch-up-now").hidden = true; // a stale "Right now" goes; a rejoin writes a fresh one
    $("catch-up-list").append(...missed.map(line));
    $("catch-up-title").textContent = "While you were away · " + catchUpCount + " updates";
    return;
  }
  if (missed.length < 2) return;
  catchUpCount = missed.length;
  $("catch-up-now").hidden = true;
  $("catch-up-title").textContent = seen === null ? "The story so far" : "While you were away · " + missed.length + " updates";
  // The scene's own card is right below: the story so far stops just before it.
  const before = seen === null && missed.at(-1).id === myScene()?.id ? missed.slice(0, -1) : missed;
  $("catch-up-list").replaceChildren(...before.map(line));
  $("catch-up").hidden = false;
}
// Last time at the table: on the first look at a table that's been quiet
// for hours (a new game night, or a player who missed one), where the story
// left off, one open quest and who to talk to next. Shared story posts and
// the journal only: never a "🔒 To:" line or the DM's own notes, and no
// Claude call. Got it hides it until the table posts again.
const LAST_TIME = () => "dnd-last-time:" + room;
let lastTimeShown = null;
function drawLastTime() {
  if (boardMode || ended || !state?.scenes?.length) { $("last-time").hidden = true; return; }
  if (lastTimeShown && lastTimeShown.room === room) { if (!lastTimeShown.done) fillLastTime(); return; }
  const card = lastTime({ scenes: state.scenes, journal, chapter: chapterNow(), place: chapterHere() });
  if (!card || storage.get(LAST_TIME()) === card.id) { $("last-time").hidden = true; return; }
  lastTimeShown = { room, id: card.id, since: card.since };
  fillLastTime(card);
}
// The journal can land after the card first shows: its quest and NPC fill in then.
// It keeps to the story as it stood when it opened, even once play resumes.
const lastTimeNow = () => lastTime({ scenes: state.scenes.filter(scene => Number(scene.id) <= Number(lastTimeShown.id)), journal, chapter: chapterNow(), place: chapterHere(), now: Infinity });
function fillLastTime(card = lastTimeNow()) {
  if (!card) return;
  const set = (id, text) => { $(id).hidden = !text; $(id).textContent = text || ""; };
  $("last-time-title").textContent = "Where we left off · " + quietFor(lastTimeShown.since);
  set("last-time-where", card.where);
  set("last-time-story", card.story);
  set("last-time-quest", card.quest ? "📜 Still open: " + card.quest.title + (card.quest.note ? ". " + card.quest.note : "") : "");
  set("last-time-npc", card.npc ? "🗣️ Talk to " + card.npc.name + (card.npc.where ? " (" + card.npc.where + ")" : "") + (card.npc.note ? ": " + card.npc.note : "") : "");
  drawNextNote();
  $("last-time").hidden = false;
}
// 📸 The card as a picture (1080 × 1350, for a group chat): drawn on this
// phone from the card's own lines, shared with the phone's share sheet where
// it can take a file, saved as a download otherwise. No Claude call, no upload.
function wrapLines(context, text, width) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (line && context.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function recapPicture(lines) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = 1350;
  const context = canvas.getContext("2d");
  const fill = context.createLinearGradient(0, 0, 0, canvas.height);
  fill.addColorStop(0, "#17191e"); fill.addColorStop(1, "#0b0c0f");
  context.fillStyle = fill; context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = "rgba(201,168,76,.55)"; context.lineWidth = 4;
  context.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);
  const styles = {
    kicker: ["600 30px 'Barlow Condensed', sans-serif", "#c9a84c", 44, 26],
    title: ["700 76px Georgia, 'Times New Roman', serif", "#f2f3f5", 86, 30],
    where: ["700 40px 'Barlow', sans-serif", "#c9a84c", 52, 26],
    story: ["italic 40px Georgia, 'Times New Roman', serif", "#e3e5e9", 56, 34],
    item: ["500 36px 'Barlow', sans-serif", "#f2f3f5", 48, 22],
    party: ["600 32px 'Barlow Condensed', sans-serif", "#a7acb6", 42, 0]
  };
  const left = 96, width = canvas.width - left * 2, bottom = canvas.height - 170;
  let y = 150;
  for (const line of lines) {
    const [font, color, height, gap] = styles[line.kind] ?? styles.item;
    context.font = font; context.fillStyle = color;
    let rows = wrapLines(context, line.text, width);
    const room = Math.max(1, Math.floor((bottom - y) / height));
    if (rows.length > room) rows = [...rows.slice(0, room - 1), rows[room - 1].replace(/\s*\S*$/, "") + "…"];
    for (const row of rows) { context.fillText(row, left, y); y += height; }
    y += gap;
    if (y > bottom) break;
  }
  context.font = "600 30px 'Barlow Condensed', sans-serif"; context.fillStyle = "#c9a84c";
  context.fillText("🎲 D&D TABLE LIVE", left, canvas.height - 96);
  return canvas;
}
$("last-time-share").onclick = async () => {
  const card = lastTimeShown ? lastTimeNow() : null;
  if (!card) return;
  $("last-time-share").disabled = true;
  try {
    await document.fonts?.ready;
    const lines = recapLines(card, { title: $("table-title").textContent, party: state.party.map(member => member.name), when: quietFor(lastTimeShown.since) });
    const blob = await new Promise(resolve => recapPicture(lines).toBlob(resolve, "image/png"));
    if (!blob) throw new Error("This browser couldn't draw the picture.");
    const file = new File([blob], "last-time-at-the-table.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Last time at the table" }); $("last-time-status").textContent = ""; return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    const link = element("a", "", "");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    $("last-time-status").textContent = "Saved the picture to your downloads.";
  } catch (error) {
    $("last-time-status").textContent = error.message;
  } finally {
    $("last-time-share").disabled = false;
  }
};
// 🛡️ Hero card: the character this phone plays, as a picture (the recap
// picture's canvas), shared with the share sheet or saved as a download.
async function sharePicture(canvas, fileName, title) {
  await document.fonts?.ready;
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("This browser couldn't draw the picture.");
  const file = new File([blob], fileName, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return "shared"; }
    catch (error) { if (error.name === "AbortError") return "cancelled"; }
  }
  const link = element("a", "", "");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  return "saved";
}
const heroMember = () => state?.party?.[Number($("character").value)] ?? null;
function drawHeroCard() {
  $("hero-card").hidden = boardMode || !state || !playsHere() || !heroMember();
}
$("hero-card-share").onclick = async () => {
  const member = heroMember();
  if (!member) return;
  $("hero-card-share").disabled = true;
  $("hero-card-status").textContent = "";
  try {
    const lines = heroCardLines(member, { title: $("table-title").textContent, hall: journal?.hall });
    const done = await sharePicture(recapPicture(lines), String(member.name).replace(/^The /, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() + "-hero-card.png", member.name);
    if (done === "saved") $("hero-card-status").textContent = "Saved the picture to your downloads.";
  } catch (error) {
    $("hero-card-status").textContent = error.message;
  } finally {
    $("hero-card-share").disabled = false;
  }
};
// 📝 The player's own note for next session: this phone's storage only. Both
// boxes (the Where we left off card and the Sheet tab) edit the same note.
const NOTE_BOXES = ["last-time-note", "sheet-next-note"];
let noteTimer = 0;
function drawNextNote() {
  const card = $("next-note-card");
  card.hidden = boardMode || !room || !state;
  const note = room ? (storage.get(nextNoteKey(room)) || "") : "";
  for (const id of NOTE_BOXES) if (document.activeElement !== $(id)) $(id).value = note;
}
function saveNextNote(from) {
  if (!room) return;
  const note = cleanNextNote($(from).value);
  if (note) storage.set(nextNoteKey(room), note); else storage.remove(nextNoteKey(room));
  for (const id of NOTE_BOXES) if (id !== from) $(id).value = note;
  $("next-note-status").textContent = note ? "Saved on this phone." : "";
}
for (const id of NOTE_BOXES) {
  $(id).maxLength = NEXT_NOTE_MAX;
  $(id).addEventListener("input", () => { clearTimeout(noteTimer); noteTimer = setTimeout(() => saveNextNote(id), 300); });
  $(id).addEventListener("blur", () => { clearTimeout(noteTimer); saveNextNote(id); });
}
$("last-time-done").onclick = () => {
  $("last-time").hidden = true;
  if (!lastTimeShown) return;
  lastTimeShown.done = true; // the next refresh leaves it shut
  storage.set(LAST_TIME(), lastTimeShown.id);
};
let catchUpCount = 0;
let catchUpAway = false;
document.addEventListener("visibilitychange", () => { if (document.hidden) catchUpAway = true; });
$("catch-up-done").onclick = () => { $("catch-up").hidden = true; };

// Fight pop-ups: a short card at the top of every phone when an enemy or a
// party member turns Bloodied, goes down, or gets back up. Compared with the
// last snapshot this phone saw from the table (a copy, so this phone's own
// quick HP changes still pop when the table confirms them); never against a
// cached snapshot, which may be hours old.
let popsSeen = null;
let actionsSeen = null; // the newest story line id this phone has popped (or skipped)
function popStatusChanges(fresh, cached) {
  popActions(fresh, cached);
  const snapshot = { combat: fresh.combat ? JSON.parse(JSON.stringify(fresh.combat)) : null, hp: JSON.parse(JSON.stringify(fresh.hp ?? {})) };
  const before = popsSeen;
  popsSeen = cached ? null : snapshot;
  if (cached || !before) return;
  const mine = myIndex() !== null ? partyName(myIndex()) : null;
  for (const change of statusChanges(before, snapshot, (fresh.party ?? []).map(member => member.name))) {
    statusPop(change.text, change.tone, change.kind === "pc" && change.who.replace(/^the /, "The ") === mine);
  }
}
// What the others at the table just did (a potion, a rage, a crit…): one
// card each. Your own character's lines don't pop on your phone; you did it.
function popActions(fresh, cached) {
  if (!Array.isArray(fresh.actions)) return;
  const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
  const since = actionsSeen;
  actionsSeen = cached ? null : Math.max(newest, actionsSeen ?? 0);
  if (cached || since === null) return;
  const mine = myIndex() !== null ? partyName(myIndex()) : null;
  for (const action of fresh.actions.filter(action => Number(action.id) > since).sort((a, b) => a.id - b.id)) {
    // Your own find opens on your phone like a chest.
    if (action.name === mine && lootFound(action.text)) { lootReveal(lootFound(action.text)); continue; }
    if (action.name === mine) continue;
    const pop = actionPop(action.name, stripFeatRound(action.text));
    if (pop) statusPop(pop.text, pop.tone);
  }
}
// ── Game night on the phones: your find opens like a chest (tap to open,
// tap to close); an award you won pops up when the DM starts the ceremony. ──
const lootQueue = [];
function lootReveal(loot) {
  lootQueue.push(loot);
  if ($("loot-reveal").hidden) nextLoot();
}
function nextLoot() {
  const loot = lootQueue.shift();
  $("loot-reveal").hidden = !loot;
  if (!loot) return;
  const rarity = lootRarity(loot.item, loot.detail);
  const card = $("loot-reveal-open");
  card.className = "loot-reveal-card is-" + rarity.key;
  $("loot-reveal-rarity").textContent = "You found something!";
  $("loot-reveal-item").textContent = "Tap to open";
  $("loot-reveal-detail").textContent = "";
  $("loot-reveal-hint").textContent = "";
  card.dataset.open = "";
  card.onclick = () => {
    if (card.dataset.open) { nextLoot(); return; }
    card.dataset.open = "1";
    card.classList.add("is-open");
    $("loot-reveal-rarity").textContent = rarity.key === "common" ? "Found" : rarity.label;
    $("loot-reveal-item").textContent = loot.item;
    $("loot-reveal-detail").textContent = loot.detail.replace(/^(legendary|very rare|rare|uncommon|common)\.\s*/i, "");
    $("loot-reveal-hint").textContent = "It's on your sheet. Tap to close.";
    navigator.vibrate?.([60, 40, 120]);
  };
  navigator.vibrate?.([80, 40, 80]);
}
// ── Secret whispers (migration 0033, or the local server): the DM's private
// note to one character. Only that player's phone shows it, as a card to
// tap open, and keeps the latest few under "Whispers from the DM". ──
const WHISPER_SEEN = () => "dnd-whisper-seen:" + room;
const whisperQueue = [];
function drawSecrets(cached) {
  const all = Array.isArray(state?.whispers) ? state.whispers : null;
  const me = myIndex() === null ? null : partyName(myIndex()) ?? null;
  const mine = all && me && !isHost ? all.filter(whisper => whisperFor(whisper, me)) : [];
  $("secrets").hidden = !mine.length;
  const list = mine.slice(-5).reverse();
  if (JSON.stringify(list.map(whisper => whisper.id)) !== $("secrets-list").dataset.ids) {
    $("secrets-list").dataset.ids = JSON.stringify(list.map(whisper => whisper.id));
    $("secrets-list").replaceChildren(...list.map(whisper => element("li", "", whisper.text)));
  }
  if (cached || !mine.length) return;
  const seen = Number(storage.get(WHISPER_SEEN())) || 0;
  const fresh = newWhispers(all, me, seen);
  if (!fresh.length) return;
  storage.set(WHISPER_SEEN(), String(fresh.at(-1).id));
  whisperQueue.push(...fresh);
  if ($("whisper-reveal").hidden) nextWhisper();
}
function nextWhisper() {
  const whisper = whisperQueue.shift();
  $("whisper-reveal").hidden = !whisper;
  if (!whisper) return;
  const card = $("whisper-reveal-open");
  card.classList.remove("is-open");
  card.dataset.open = "";
  $("whisper-reveal-text").textContent = "Only you can see this. Keep your screen to yourself, then tap to read.";
  $("whisper-reveal-hint").textContent = "Tap to read";
  card.onclick = () => {
    if (card.dataset.open) { nextWhisper(); return; }
    card.dataset.open = "1";
    card.classList.add("is-open");
    $("whisper-reveal-text").textContent = whisper.text;
    $("whisper-reveal-hint").textContent = "Tap to close. It stays under Whispers from the DM.";
  };
  navigator.vibrate?.([40, 60, 40]);
}
// The DM's tool: pick a character, write it (or have Claude draft a vision), send.
function drawWhisperForm() {
  const to = $("whisper-to");
  const names = (state?.party ?? []).map(member => member.name);
  if (JSON.stringify([...to.options].map(option => option.textContent)) !== JSON.stringify(names.map(name => name.replace(/^The /, "")))) {
    const picked = to.value;
    to.replaceChildren(...names.map((name, index) => new Option(name.replace(/^The /, ""), String(index))));
    if (picked && names[Number(picked)]) to.value = picked;
  }
  $("whisper-draft").hidden = !state?.ai || !backend.dmAsk;
  const sent = (Array.isArray(state?.whispers) ? state.whispers : []).slice(-5).reverse();
  if (JSON.stringify(sent.map(whisper => whisper.id)) !== $("whisper-sent").dataset.ids) {
    $("whisper-sent").dataset.ids = JSON.stringify(sent.map(whisper => whisper.id));
    $("whisper-sent").replaceChildren(...sent.map(whisper => element("li", "", "To " + String(whisper.name ?? "?").replace(/^The /, "") + ": " + whisper.text)));
  }
}
$("whisper").ontoggle = () => { if ($("whisper").open) drawWhisperForm(); };
$("whisper-draft").onclick = async () => {
  drawWhisperForm();
  const index = Number($("whisper-to").value);
  if (!state?.party?.[index]) return;
  const button = $("whisper-draft");
  button.disabled = true;
  $("whisper-status").textContent = "Claude is drafting a vision for " + partyName(index).replace(/^The /, "") + "…";
  try {
    const { answer } = await backend.dmAsk(room, "dm", whisperPrompt(partyName(index), $("whisper-text").value), dmTableState());
    const text = whisperFromAnswer(answer);
    if (text) $("whisper-text").value = text;
    $("whisper-status").textContent = text ? "Drafted. Change anything you like, then send it." : "Claude didn't write one. Try again or write your own.";
  } catch (error) {
    $("whisper-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
$("whisper-form").onsubmit = async event => {
  event.preventDefault();
  drawWhisperForm();
  const index = Number($("whisper-to").value);
  const text = $("whisper-text").value.replace(/\s+/g, " ").trim();
  if (!state?.party?.[index]) return;
  if (!text) { $("whisper-status").textContent = "Write the whisper first."; return; }
  if (!backend.whisperSend) { $("whisper-status").textContent = "Whispers need the latest server."; return; }
  const button = event.submitter;
  button.disabled = true;
  $("whisper-status").textContent = "Sending…";
  try {
    await backend.whisperSend(room, index, text);
    $("whisper-text").value = "";
    $("whisper-status").textContent = "🤫 Sent to " + partyName(index).replace(/^The /, "") + "'s phone only." + (state.here?.some(entry => entry.character === index) ? "" : " Their phone isn't at the table yet; they'll see it when it joins.");
    sync();
  } catch (error) {
    $("whisper-status").textContent = /could not find the function/i.test(error.message) ? "Whispers need the latest database update (migration 0033)." : error.message;
  } finally {
    button.disabled = false;
  }
};

// ── The party mood meter: four reaction buttons on every phone, and a live
// meter with rising emojis on the TV board. ──
let moodOff = false;
function drawMoodBar() {
  const bar = $("mood-bar");
  bar.hidden = moodOff || ended || !backend.moodTap || !Array.isArray(state?.mood);
  if (bar.hidden || bar.childElementCount) return;
  bar.replaceChildren(...MOODS.map(mood => {
    const button = element("button", "mood-btn");
    button.type = "button";
    button.setAttribute("aria-label", mood.label + " (shows on the TV)");
    button.append(element("b", "", mood.icon), element("span", "", mood.label));
    button.onclick = () => {
      button.classList.remove("is-sent");
      void button.offsetWidth;
      button.classList.add("is-sent");
      setTimeout(() => button.classList.remove("is-sent"), 500);
      navigator.vibrate?.(25);
      backend.moodTap(room, mood.kind).catch(error => {
        if (/could not find the function/i.test(error.message)) { moodOff = true; drawMoodBar(); }
      });
    };
    return button;
  }));
}
let moodSeen = null;
let moodHideTimer = 0;
function drawBoardMood(cached) {
  const taps = Array.isArray(state?.mood) ? state.mood : [];
  const newest = Math.max(0, ...taps.map(tap => Number(tap.id) || 0));
  const fresh = moodSeen === null || cached ? [] : taps.filter(tap => Number(tap.id) > moodSeen && tap.seconds <= 10);
  if (!cached) moodSeen = Math.max(newest, moodSeen ?? 0);
  const summary = moodSummary(taps);
  const box = $("board-mood");
  if (summary.total) {
    box.hidden = false;
    setText("board-mood-word", moodWord(summary));
    $("board-mood-needle").style.left = (50 + summary.score * 46) + "%";
    setText("board-mood-counts", MOODS.filter(mood => summary.counts[mood.kind]).map(mood => mood.icon + " " + summary.counts[mood.kind]).join("   "));
    clearTimeout(moodHideTimer);
    moodHideTimer = setTimeout(() => { box.hidden = true; }, 21000);
  }
  if (reduceMotion()) return;
  const layer = $("board-mood-float");
  for (const tap of fresh.slice(-12)) {
    const bubble = element("span", "", moodIcon(tap.kind));
    bubble.style.left = (8 + Math.random() * 84) + "%";
    bubble.style.setProperty("--drift", Math.round(Math.random() * 120 - 60) + "px");
    bubble.style.animationDelay = (Math.random() * 0.6).toFixed(2) + "s";
    layer.append(bubble);
    setTimeout(() => bubble.remove(), 4200);
  }
}

// ── Spectator seats: ?room=…&board=1&stands=1 is the TV board on a
// spectator's own phone, with a bar to take a seat (a name, kept on the
// phone) and chant for a hero. Every board shows how many are in the stands
// and the latest chants. A chant never touches the game. ──
// Read from the address itself: this runs before `boardMode` is declared.
const standsMode = new URLSearchParams(location.search).get("board") === "1" && new URLSearchParams(location.search).get("stands") === "1";
const STANDS_NAME_KEY = "dnd-stands-name";
const stands = { at: 0, off: false, hero: null, seen: null, note: "", sig: "", editing: false };
const standsName = () => cleanStandsName(storage.get(STANDS_NAME_KEY));
function takeSeat(force = false) {
  if (!standsMode || stands.off || ended || !backend.spectate || !state) return Promise.resolve(false);
  const name = standsName();
  if (!name || (!force && Date.now() - stands.at < 30000)) return Promise.resolve(Boolean(name));
  stands.at = Date.now();
  return backend.spectate(room, name).then(result => {
    if (result === null) { stands.off = true; drawStandsBar(); return false; }
    return true;
  }, error => { stands.at = 0; stands.note = error.message; drawStandsBar(); return false; });
}
function chantFor(kind, button) {
  if (stands.hero === null || !state?.party?.[stands.hero]) { stands.note = "Pick a hero first."; drawStandsBar(); return; }
  button.classList.remove("is-sent");
  void button.offsetWidth;
  button.classList.add("is-sent");
  navigator.vibrate?.(25);
  const hero = stands.hero;
  const send = () => backend.cheer(room, hero, kind);
  send().catch(error => {
    if (/take a seat/i.test(error.message)) return takeSeat(true).then(ok => ok ? send() : false);
    throw error;
  }).then(ok => {
    stands.note = ok === false ? "Easy: one chant every few seconds." : "";
    drawStandsBar();
  }, error => {
    if (/could not find the function/i.test(error.message)) stands.off = true;
    else stands.note = error.message;
    drawStandsBar();
  });
}
function drawStandsBar() {
  const bar = $("stands-bar");
  bar.hidden = !standsMode || stands.off || ended || !backend.spectate || !state?.party;
  if (bar.hidden) return;
  const name = standsName();
  const heroes = state.party.map(member => member?.name ?? "");
  if (stands.hero !== null && !heroes[stands.hero]) stands.hero = null;
  const sig = JSON.stringify([name, stands.editing, heroes, stands.hero, stands.note]);
  if (sig === stands.sig) return;
  stands.sig = sig;
  if (!name || stands.editing) {
    const input = element("input", "stands-name");
    input.maxLength = STANDS_NAME_MAX;
    input.placeholder = "Your name in the stands";
    input.setAttribute("aria-label", "Your name in the stands");
    input.value = name;
    const go = element("button", "cta", "👀 Take a seat");
    go.type = "button";
    const sit = () => {
      const next = cleanStandsName(input.value);
      if (!next) { input.focus(); return; }
      storage.set(STANDS_NAME_KEY, next);
      stands.editing = false;
      stands.note = "";
      takeSeat(true);
      drawStandsBar();
    };
    go.onclick = sit;
    input.onkeydown = event => { if (event.key === "Enter") sit(); };
    bar.replaceChildren(element("p", "stands-title", "Watching, not playing? Take a seat and cheer the party on."), input, go,
      ...(stands.note ? [element("p", "stands-note", stands.note)] : []));
    return;
  }
  const who = element("p", "stands-title", "In the stands as " + name + " · ");
  const change = element("button", "stands-change", "change");
  change.type = "button";
  change.onclick = () => { stands.editing = true; drawStandsBar(); };
  who.append(change);
  const chips = element("div", "stands-heroes");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Cheer for");
  heroes.forEach((hero, index) => {
    if (!hero) return;
    const chip = element("button", "chip" + (stands.hero === index ? " is-on" : ""), hero.replace(/^The /, ""));
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(stands.hero === index));
    chip.onclick = () => { stands.hero = index; stands.note = ""; drawStandsBar(); };
    chips.append(chip);
  });
  const row = element("div", "mood-bar stands-chants");
  row.replaceChildren(...CHANTS.map(chant => {
    const button = element("button", "mood-btn");
    button.type = "button";
    button.setAttribute("aria-label", chant.label + " (shows on the TV)");
    button.append(element("b", "", chant.icon), element("span", "", chant.label));
    button.onclick = () => chantFor(chant.kind, button);
    return button;
  }));
  bar.replaceChildren(who, chips, row, ...(stands.note ? [element("p", "stands-note", stands.note)] : []));
}
function drawBoardStands(cached) {
  const line = standsLine(state?.stands);
  const count = $("board-stands-count");
  setText("board-stands-count", line);
  count.hidden = !line;
  const list = Array.isArray(state?.chants) ? state.chants : [];
  const newest = Math.max(0, ...list.map(chant => Number(chant.id) || 0));
  const fresh = cached ? [] : newChants(list, stands.seen);
  if (!cached) stands.seen = Math.max(newest, stands.seen ?? 0);
  const layer = $("board-stands-chants");
  for (const chant of fresh) {
    const item = element("li", "board-chant", chantText(chant));
    layer.append(item);
    setTimeout(() => item.remove(), 9000);
  }
  while (layer.childElementCount > 4) layer.firstElementChild.remove();
}
// A player who isn't playing tonight can move to the stands.
function drawStandsLink() {
  const link = $("stands-link");
  link.hidden = isHost || boardMode || ended || !state?.party || !backend.spectate || stands.off || !Array.isArray(state?.chants);
  if (!link.hidden) link.href = "?room=" + room + "&board=1&stands=1";
}
setInterval(() => { if (standsMode && !document.hidden) takeSeat(); }, 30000);

function popMyAwards(previous, cached) {
  if (cached || !previous || boardMode || !playsHere()) return;
  const latest = state.scenes.at(-1);
  if (!latest || previous.scenes.some(scene => scene.id === latest.id)) return;
  const mine = myIndex() !== null ? partyName(myIndex()) : null;
  const won = mine ? awardsFor(parseAwards(latest.text), mine) : [];
  for (const award of won) statusPop(award.icon + " You won " + award.title + "!" + (award.why ? " (" + award.why + ")" : ""), "gold", true);
  if (won.length) navigator.vibrate?.([100, 60, 100, 60, 200]);
}

// ── Inspiration votes: the DM opens a vote on the TV, every phone votes for
// someone else at the table, and the most votes earn 5e Inspiration
// (advantage on one roll; ties all earn it). Ballots are story posts the
// story and the AI DM ignore; using it is a post too ("⭐ Uses Inspiration").
// No Claude call and no database change. ──
const partyNames = () => (state?.party ?? []).map(member => member.name).filter(Boolean);
const votePlay = () => state && !ended && Boolean(backend.postAction) && Array.isArray(state.actions);
const voteState = () => votePlay() ? voteNow(state.scenes ?? [], state.actions, partyNames()) : null;
let voteBusy = false;
function drawVoteHost() {
  const now = voteState();
  const open = Boolean(now?.open);
  $("vote-form").hidden = open || !votePlay();
  $("vote-live").hidden = !open;
  if (!votePlay()) setText("vote-status", "Votes need story posts at this table.");
  if (!open) return;
  const names = partyNames();
  const voted = now.votes.size;
  setText("vote-now", "⭐ On the TV: " + voted + " of " + names.length + " voted." + (now.top ? " Leading: " + now.leaders.map(name => name.replace(/^The /, "")).join(" and ") + " (" + now.top + ")." : ""));
  $("vote-close").disabled = voteBusy;
}
$("vote").ontoggle = () => { if ($("vote").open) drawVoteHost(); };
$("vote-form").onsubmit = async event => {
  event.preventDefault();
  if (voteBusy || !votePlay()) return;
  voteBusy = true;
  try {
    await backend.postScene(room, voteScene($("vote-question").value));
    $("vote-question").value = "";
    $("vote-status").textContent = "⭐ The vote is on the TV. Every phone at the table can vote now.";
    await sync();
  } catch (error) {
    $("vote-status").textContent = error.message;
  } finally {
    voteBusy = false;
    drawVoteHost();
  }
};
$("vote-close").onclick = async () => {
  const now = voteState();
  if (!now?.open || voteBusy) return;
  voteBusy = true;
  $("vote-close").disabled = true;
  try {
    await backend.postScene(room, voteResultScene(now.leaders, now.top));
    $("vote-status").textContent = now.leaders.length ? "⭐ Inspiration awarded on the TV." : "Nobody voted, so the TV says so.";
    await sync();
  } catch (error) {
    $("vote-status").textContent = error.message;
  } finally {
    voteBusy = false;
    drawVoteHost();
  }
};
// The ballot on each phone: one button per other character.
function drawBallot() {
  const box = $("ballot");
  const now = voteState();
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  const show = Boolean(now?.open && me && playsHere());
  box.hidden = !show;
  if (!show) { box.dataset.key = ""; return; }
  const mine = now.votes.get(me) ?? null;
  const key = now.round + ":" + me + ":" + (mine ?? "") + ":" + partyNames().join("\u0001") + ":" + voteBusy;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const buttons = partyNames().filter(name => name !== me).map(name => {
    const button = element("button", name === mine ? "chip is-active" : "chip", name.replace(/^The /, ""));
    button.type = "button";
    button.disabled = voteBusy;
    button.setAttribute("aria-pressed", String(name === mine));
    button.onclick = async () => {
      voteBusy = true;
      drawBallot();
      try {
        await backend.postAction(room, index, voteBallot(name, now.round));
        navigator.vibrate?.(25);
        await sync();
      } catch (error) {
        statusPop("Your vote didn't go in: " + error.message, "down", true);
      } finally {
        voteBusy = false;
        drawBallot();
      }
    };
    return button;
  });
  box.replaceChildren(
    element("p", "eyebrow gold", "⭐ INSPIRATION VOTE"),
    element("p", "", now.question.charAt(0).toUpperCase() + now.question.slice(1)),
    element("div", "chip-row", ""),
    element("p", "fineprint", mine ? "You voted for " + mine.replace(/^The /, "") + ". Tap someone else to change it." : "Secret ballot: the TV only shows how many are in."));
  box.querySelector(".chip-row").replaceChildren(...buttons);
}
// 🔮 Call the round: between your own turns, one tap calls something about the
// round (see roundCallNow). The answer comes from the fight's own hits, read
// from the whole session once the room's latest posts no longer reach back.
let callBusy = false;
let callsTold = { room: null, seen: new Set() };
const callHeroes = () => state?.combat ? combatOrder(state.combat, state.party ?? []).filter(entry => entry.kind === "pc").sort((a, b) => a.character - b.character).map(entry => entry.name) : partyNames();
// Every post this screen has seen, the newest wording of each: a hit the DM
// applied keeps its mark after it leaves the room's latest posts.
let callLog = { room: null, read: null, posts: new Map() };
function callPosts() {
  if (callLog.room !== room) callLog = { room, read: null, posts: new Map() };
  if (tavernLog.room === room && callLog.read !== tavernLog.actions) {
    callLog.read = tavernLog.actions;
    for (const action of tavernLog.actions) callLog.posts.set(String(action.id), action);
  }
  for (const action of state?.actions ?? []) callLog.posts.set(String(action.id), action);
  return [...callLog.posts.values()];
}
const fightCalls = () => roundCalls(state, callPosts(), partyNames());
// Enemies are named as answers only when nobody is hidden: with fog of war,
// night or weather on, or before the map and the sky are read, another
// question is asked.
const foesInTheOpen = () => !backend.map || mapMissing || (journalLoaded && mapReadFor === callFight(state) && !mapTerrain.fog && !mapTerrain.sight);
const roundToCall = () => state?.combat?.turn && !heldNow() ? roundCallNow(state, callPosts(), callHeroes(), foesInTheOpen()) : null;
function drawRoundCall() {
  const box = $("round-call");
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  const ready = Boolean(votePlay() && me && playsHere());
  if (ready) { tavernCatchUp(); tellMyCalls(me); }
  const open = ready && state.combat?.turn !== "pc:" + index ? roundToCall() : null;
  box.hidden = !open || !callHeroes().includes(me);
  if (box.hidden) { box.dataset.key = ""; return; }
  const rounds = fightCalls();
  const calls = rounds.find(entry => entry.key === open.fight + ":" + open.round)?.calls ?? new Map();
  const mine = calls.get(me)?.kind === open.kind ? calls.get(me).pick : null;
  const last = rounds.filter(entry => entry.fight === open.fight && entry.over && entry.played && entry.calls.has(me)).at(-1);
  const score = callTally(rounds).find(row => row.name === me);
  const key = JSON.stringify([open, me, mine, callBusy, last?.key, last?.right, score, calls.size]);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const buttons = open.options.map(option => {
    const picked = callPick(option);
    const button = element("button", picked === mine ? "chip is-active" : "chip", option.replace(/^The /, ""));
    button.type = "button";
    button.disabled = callBusy;
    button.setAttribute("aria-pressed", String(picked === mine));
    button.onclick = async () => {
      if (callBusy || picked === mine) return;
      callBusy = true;
      drawRoundCall();
      try {
        await backend.postAction(room, index, roundCallPost(open.kind, option, open.fight, open.round));
        navigator.vibrate?.(25);
        await sync();
      } catch (error) {
        statusPop("Your call didn't go in: " + error.message, "down", true);
      } finally {
        callBusy = false;
        drawRoundCall();
      }
    };
    return button;
  });
  const chips = element("div", "chip-row", "");
  chips.append(...buttons);
  box.replaceChildren(
    element("p", "eyebrow gold", "🔮 CALL ROUND " + open.round),
    element("p", "", open.question),
    chips,
    element("p", "fineprint", (mine ? "You called " + mine.replace(/^The /, "") + ". You can change it until the first hit lands." : "Bragging rights only: it changes nothing in the fight.")
      + (score ? " Tonight: " + score.right + " of " + score.called + " right." : "")),
    ...(last ? [element("p", "fineprint", (last.right.includes(me) ? "✓ You called it. " : "Not this time. ") + callAnswer(last, last.calls.get(me).kind) + ".")] : []));
}
// A round I called is settled: a cheer on my phone if I was right. Rounds
// already over when the table opened stay quiet.
function tellMyCalls(me) {
  const over = fightCalls().filter(entry => entry.over && entry.calls.has(me));
  if (callsTold.room !== room) callsTold = { room, seen: new Set(over.map(entry => entry.key)) };
  for (const entry of over) {
    if (callsTold.seen.has(entry.key)) continue;
    callsTold.seen.add(entry.key);
    if (entry.right.includes(me)) statusPop("🔮 You called it! " + callAnswer(entry, entry.calls.get(me).kind) + ".", "gold", true, 5000);
  }
}
// The TV: how many calls are in for the round, and who got it right once the
// round is over (nothing when nobody did). What each player called stays
// off the TV until then.
function boardCalls(first) {
  const box = $("board-call");
  const open = votePlay() ? roundToCall() : null;
  const rounds = votePlay() ? fightCalls() : [];
  const count = open ? rounds.find(entry => entry.key === open.fight + ":" + open.round)?.calls.size ?? 0 : 0;
  box.hidden = !count;
  if (count) setText("board-call", "🔮 Round " + open.round + ": " + open.question + " " + count + " of " + callHeroes().length + " called it on their phones.");
  const over = rounds.filter(entry => entry.over);
  if (first || !board.calls) { board.calls = new Set(over.map(entry => entry.key)); return; }
  for (const entry of over) {
    if (board.calls.has(entry.key)) continue;
    board.calls.add(entry.key);
    const show = callShow(entry, callTally(rounds));
    if (show) boardShow({ type: "hero", ...show });
  }
}
// Holding Inspiration: a callout on the phone and a button in the dice tray.
// The room read keeps only the latest 30 updates and 40 posts, so who holds it
// comes from the whole session (read once a visit, and again when a new award
// or use shows up), merged with the live read.
let inspireLog = { room: null, scenes: [], actions: [], seen: null, busy: false };
const inspireKey = () => [...(state?.scenes ?? []).filter(scene => String(scene.text).startsWith("⭐ Inspiration: ")).map(scene => "s" + scene.id),
  ...(state?.actions ?? []).filter(action => String(action.text).startsWith("⭐ Uses Inspiration")).map(action => "a" + action.id)].join(",");
function inspireLoad() {
  if (!state || !backend.sessionLog || inspireLog.busy) return;
  const key = inspireKey();
  if (inspireLog.room === room && inspireLog.seen === key) return;
  const at = room;
  inspireLog.busy = true;
  backend.sessionLog(at).then(log => {
    inspireLog = { room: at, scenes: log?.scenes ?? [], actions: log?.actions ?? [], seen: key, busy: false };
  }).catch(() => {
    inspireLog = { ...inspireLog, room: at, seen: key, busy: false };
  }).finally(() => { if (at === room) drawInspiration(false); });
}
const mergeById = (older, live) => [...new Map([...older, ...live].map(entry => [String(entry.id), entry])).values()];
function myInspiration() {
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  if (!me || !state || ended) return false;
  const whole = inspireLog.room === room;
  return inspirationHeld(whole ? mergeById(inspireLog.scenes, state.scenes ?? []) : state.scenes ?? [],
    whole ? mergeById(inspireLog.actions, state.actions ?? []) : state.actions ?? [], me, partyNames());
}
function drawInspiration(load = true) {
  if (load) inspireLoad();
  $("inspire-held").hidden = !myInspiration();
  drawInspireDice();
}
// Advantage only changes a single d20 (dice.js): no button on damage or healing.
function singleD20() {
  const parsed = parseDice($("dice-expression").value.trim() || "d20");
  const faces = parsed ? parsed.dice.reduce((count, die) => count + die.count, 0) : 0;
  return Boolean(parsed) && faces === 1 && parsed.dice[0].sides === 20 && parsed.dice[0].sign === 1;
}
function drawInspireDice() {
  const button = $("dice-inspire");
  button.hidden = !myInspiration() || !votePlay() || dice.locked || dice.mode === "advantage" || !singleD20();
}
$("dice-inspire").onclick = async () => {
  const index = myIndex();
  if (index === null || !myInspiration() || !singleD20()) { drawInspireDice(); return; }
  $("dice-inspire").disabled = true;
  try {
    // Two devices (a phone and a tab) can both still show the star: each tags
    // its use, and only the first use after the award gets the advantage.
    const tag = Math.random().toString(36).slice(2, 8).padEnd(4, "0");
    await backend.postAction(room, index, useInspiration($("dice-for-text").value || dice.label || "", tag));
    // A fresh read of the table after the post (not sync(), which skips while
    // another refresh is running and swallows errors): advantage only when
    // this device's use is the one that spent the award.
    const me = partyName(index);
    let spender = null;
    for (let attempt = 0; attempt < 3 && spender?.tag !== tag; attempt++) {
      if (attempt) await new Promise(resolve => setTimeout(resolve, 700));
      const fresh = await backend.room(room).catch(() => null);
      if (!fresh) continue;
      const whole = inspireLog.room === room;
      spender = inspirationSpender(whole ? mergeById(inspireLog.scenes, fresh.scenes ?? []) : fresh.scenes ?? [],
        whole ? mergeById(inspireLog.actions, fresh.actions ?? []) : fresh.actions ?? [], me, partyNames());
      if (spender && spender.tag !== tag) break;
    }
    sync();
    if (spender?.tag !== tag) {
      statusPop(spender ? "⭐ Your Inspiration was already used on another device, so this roll is normal."
        : "⭐ Couldn't confirm your Inspiration with the table, so this roll is normal. Ask the DM if it should have advantage.", "down", true);
      return;
    }
    setDiceMode("advantage");
    previewDice();
    statusPop("⭐ Inspiration used: this roll has advantage.", "gold", true);
  } catch (error) {
    statusPop("Couldn't use Inspiration: " + error.message, "down", true);
  } finally {
    $("dice-inspire").disabled = false;
    drawInspiration();
  }
};
// ── Plot twists: once a session, a player slips the DM one secret twist.
// It's a post the story, the TV and every other prompt leave out; the AI DM
// reads it in TABLE STATE, and a human DM's phone lists it here. Whether this
// character has used theirs comes from the whole session (the room read only
// keeps the latest posts), read when the card opens and before sending. ──
let twistLog = { room: null, actions: [] };
let twistBusy = false;
async function twistLoad() {
  if (!backend.sessionLog) return;
  const at = room;
  const log = await backend.sessionLog(at).catch(() => null);
  if (log && at === room) twistLog = { room: at, actions: log.actions ?? [] };
}
const twistActions = () => twistLog.room === room ? mergeById(twistLog.actions, state?.actions ?? []) : state?.actions ?? [];
function drawTwist() {
  const box = $("twist");
  const humanDm = isHost && !aiDmEnabled();
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  box.hidden = !state || ended || !votePlay() || (!humanDm && !(me && playsHere()));
  if (box.hidden) return;
  const twists = sessionTwists(twistActions(), partyNames());
  $("twist-dm").hidden = !humanDm;
  $("twist-form").hidden = humanDm;
  if (humanDm) {
    box.querySelector("summary").textContent = "🌀 Secret plot twists from the players (" + twists.length + ")";
    renderInto($("twist-dm"), twists.length ? twists.map(twist => element("li", "", twist.name.replace(/^The /, "") + ": " + twist.text))
      : [element("li", "fineprint", "None yet. Each player can send one a session; work it in your own way.")]);
    return;
  }
  box.querySelector("summary").textContent = "🌀 Slip the DM a secret plot twist";
  const mine = twists.find(twist => twist.name === me);
  $("twist-text").hidden = Boolean(mine);
  $("twist-send").hidden = Boolean(mine);
  $("twist-send").disabled = twistBusy;
  if (mine) setText("twist-status", "🌀 Your twist is with the DM: “" + mine.text + "” Watch for it.");
}
$("twist").ontoggle = () => { if ($("twist").open) twistLoad().then(drawTwist); };
$("twist-form").onsubmit = async event => {
  event.preventDefault();
  const index = myIndex();
  const text = $("twist-text").value.trim();
  if (twistBusy || index === null || !text) return;
  twistBusy = true;
  drawTwist();
  try {
    await twistLoad();
    if (twistUsed(twistActions(), partyName(index), partyNames())) {
      setText("twist-status", "You've already sent your twist this session.");
      return;
    }
    await backend.postAction(room, index, twistPost(text.slice(0, TWIST_CHARS)));
    $("twist-text").value = "";
    navigator.vibrate?.(25);
    await sync();
    await twistLoad();
  } catch (error) {
    setText("twist-status", "Your twist didn't go in: " + error.message);
  } finally {
    twistBusy = false;
    drawTwist();
  }
};
function popMyInspiration(previous, cached) {
  if (cached || !previous || boardMode || !playsHere()) return;
  const latest = state.scenes.at(-1);
  if (!latest || previous.scenes.some(scene => scene.id === latest.id)) return;
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  if (!me || !inspirationWinners(latest.text, partyNames()).includes(me)) return;
  statusPop("⭐ You earned Inspiration! Use it in the dice tray for advantage on one roll.", "gold", true);
  navigator.vibrate?.([100, 60, 200]);
}
// The TV: the question and how many ballots are in, while the vote is open.
function drawVoteBoard() {
  const now = voteState();
  const open = Boolean(now?.open);
  $("board-vote").hidden = !open;
  if (!open) return;
  setText("board-vote-question", now.question.charAt(0).toUpperCase() + now.question.slice(1));
  const names = partyNames();
  setText("board-vote-count", now.votes.size + " of " + names.length + " vote" + (names.length === 1 ? "" : "s") + " in");
}

// ── Tavern games: the DM opens a game on the TV, each phone plays once
// (arm wrestling, a drinking contest or liar's dice), the TV shows the pot and
// every score, and last call pays the winner. Entries and winnings are story
// posts ("🍺 …") the AI DM doesn't answer; the host's phone puts the gold on
// the sheets. No Claude call and no database change. ──
// The room read keeps only the latest 30 updates and 40 posts, so a game
// left open through a busy scene would lose its early players. When either
// list is full and no longer overlaps what was read of the whole session,
// the session is read again and merged in.
let tavernLog = { room: null, scenes: [], actions: [], busy: false };
const byId = list => [...list].sort((a, b) => Number(a.id) - Number(b.id));
function tavernLists(live = state) {
  const scenes = live?.scenes ?? [], actions = live?.actions ?? [];
  if (tavernLog.room !== room) return { scenes, actions };
  return { scenes: byId(mergeById(tavernLog.scenes, scenes)), actions: mergeById(tavernLog.actions, actions) };
}
function tavernGap(live = state) {
  if (!backend.sessionLog || isPractice()) return false;
  const scenes = live?.scenes ?? [], actions = live?.actions ?? [];
  if (scenes.length < 30 && actions.length < 40) return false;
  if (tavernLog.room !== room) return true;
  const newest = list => Math.max(0, ...list.map(item => Number(item.id) || 0));
  const oldest = list => Math.min(...list.map(item => Number(item.id) || Infinity));
  return (scenes.length >= 30 && oldest(scenes) > newest(tavernLog.scenes)) || (actions.length >= 40 && oldest(actions) > newest(tavernLog.actions));
}
async function tavernLoad() {
  if (!backend.sessionLog || isPractice()) return false;
  const at = room;
  const log = await backend.sessionLog(at).catch(() => null);
  if (!log || at !== room) return false;
  tavernLog = { room: at, scenes: log.scenes ?? [], actions: log.actions ?? [], busy: false };
  return true;
}
function tavernCatchUp() {
  if (tavernLog.busy || !tavernGap()) return;
  tavernLog.busy = true;
  tavernLoad().then(loaded => { tavernLog.busy = false; if (loaded) { drawTavernBoard(); drawCampBoard(); if (!boardMode) { drawTavern(); drawCamp(); drawRoundCall(); } if (isHost) { drawTavernHost(); drawCampHost(); } } },
    () => { tavernLog.busy = false; });
}
const tavernState = () => {
  if (!votePlay()) return null;
  tavernCatchUp();
  const { scenes, actions } = tavernLists();
  return tavernNow(scenes, actions, partyNames());
};
const TAVERN_CUP = round => "dnd-tavern-cup:" + room + ":" + round;
const DIE_FACES = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const signedBonus = value => (value >= 0 ? "+" : "−") + Math.abs(value);
let tavernBusy = false;
function drawTavernHost() {
  const now = tavernState();
  const open = Boolean(now?.open);
  $("tavern-form").hidden = open || !votePlay();
  $("tavern-live").hidden = !open;
  if (!votePlay()) setText("tavern-status", "Tavern games need story posts at this table.");
  if (!open) return;
  const names = partyNames();
  setText("tavern-now", now.game.icon + " On the TV: " + now.game.name + ", " + now.entries.length + " of " + names.length + " played."
    + (now.leaders.length ? " Leading: " + now.leaders.map(name => name.replace(/^The /, "")).join(" and ") + " (" + now.top + ")." : "")
    + (now.stake ? " Pot: " + now.pot + " gp." : ""));
  $("tavern-close").disabled = tavernBusy;
}
$("tavern").ontoggle = () => { if ($("tavern").open) drawTavernHost(); };
$("tavern-form").onsubmit = async event => {
  event.preventDefault();
  if (tavernBusy || !votePlay()) return;
  tavernBusy = true;
  try {
    const stake = tavernStake($("tavern-stake").value);
    await backend.postScene(room, tavernScene($("tavern-game").value, stake));
    $("tavern-status").textContent = "🍺 The game is on the TV. Every phone at the table can play once" + (stake ? ", " + stake + " gp a head." : ".");
    await sync();
  } catch (error) {
    $("tavern-status").textContent = error.message;
  } finally {
    tavernBusy = false;
    drawTavernHost();
  }
};
$("tavern-close").onclick = async () => {
  if (tavernBusy || !tavernState()?.open) return;
  tavernBusy = true;
  $("tavern-close").disabled = true;
  const missed = [];
  try {
    // Every entry counts, not only the ones still in the room read: settle
    // from the whole session, read now (another screen may have called it).
    await tavernLoad();
    const { scenes, actions } = tavernLists();
    const now = tavernNow(scenes, actions, partyNames());
    const settle = now?.open ? tavernSettle(now) : null;
    if (!settle) { $("tavern-status").textContent = "🍺 Last call was already called for this game."; await sync(); return; }
    // Last call first, so a second press here can't pay twice. Each gold line
    // carries the game's tag, so a second screen's payout is skipped too.
    await backend.postScene(room, settle.scene);
    for (const post of settle.posts) {
      const index = (state.party ?? []).findIndex(member => member.name === post.name);
      if (index < 0) { missed.push(post.name); continue; }
      try { await backend.postAction(room, index, post.text); } catch { missed.push(post.name); }
    }
    $("tavern-status").textContent = missed.length
      ? "Last call is on the TV, but the gold for " + missed.map(name => name.replace(/^The /, "")).join(" and ") + " didn't go in. Change their gold on the sheet."
      : settle.posts.length ? "🍺 Last call is on the TV, and the gold goes on the sheets." : "🍺 Last call is on the TV.";
    await sync();
  } catch (error) {
    $("tavern-status").textContent = error.message;
  } finally {
    tavernBusy = false;
    drawTavernHost();
  }
};
async function tavernPlay(index, text, pop) {
  tavernBusy = true;
  drawTavern();
  try {
    await backend.postAction(room, index, text);
    navigator.vibrate?.(25);
    statusPop(pop, "gold", true);
    await sync();
  } catch (error) {
    statusPop("Your turn didn't go in: " + error.message, "down", true);
  } finally {
    tavernBusy = false;
    drawTavern();
  }
}
// The game on each phone: one roll (or, for liar's dice, a cup and a claim).
function drawTavern() {
  const box = $("tavern-play");
  const now = tavernState();
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  const show = Boolean(now?.open && me && playsHere());
  box.hidden = !show;
  if (!show) { box.dataset.key = ""; return; }
  const mine = now.entries.find(entry => entry.name === me) ?? null;
  const gold = readInventory(state.party[index]?.moves).gold;
  const cup = now.game.key === "liar" ? readJson(TAVERN_CUP(now.round), null) : null;
  const key = [now.round, me, mine?.id ?? "", gold, Array.isArray(cup) ? cup.join("") : "", tavernBusy, now.entries.length].join(":");
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const head = [element("p", "eyebrow gold", "🍺 TAVERN GAME · " + now.game.name.toUpperCase()), element("p", "", now.game.how),
    element("p", "fineprint", now.stake ? now.stake + " gp a head. Pot so far: " + now.pot + " gp." : "For bragging rights: no gold on the line.")];
  if (mine) { box.replaceChildren(...head, element("p", "tavern-mine", "You're in: " + mine.text.replace(/^🍺 [^:]+: /u, "") + ". Wait for last call.")); return; }
  if (gold < now.stake) { box.replaceChildren(...head, element("p", "tavern-mine", "You need " + now.stake + " gp to play (you have " + gold + ").")); return; }
  const bonus = rollAskBonus(now.game.ask, sheets[me]) ?? 0;
  const expression = "d20" + (bonus >= 0 ? "+" : "-") + Math.abs(bonus);
  const row = element("div", "chip-row", "");
  const button = (label, onclick, className = "cta") => {
    const item = element("button", className, label);
    item.type = "button";
    item.disabled = tavernBusy;
    item.onclick = onclick;
    return item;
  };
  if (now.game.key !== "liar") {
    row.append(button(now.game.icon + " " + now.game.verb + " (" + now.game.ask.roll + " " + signedBonus(bonus) + ")", () => {
      const result = roll(expression);
      tavernPlay(index, tavernEntry(now.game.key, now.round, result), now.game.icon + " You rolled " + result.total + (result.natural === 20 ? ". Natural 20!" : result.natural === 1 ? ". Natural 1…" : "."));
    }));
    box.replaceChildren(...head, row);
    return;
  }
  if (!Array.isArray(cup) || cup.length !== 5) {
    row.append(button("🎲 " + now.game.verb, () => {
      // Kept on this phone for this game, so a reload can't shake again.
      storage.set(TAVERN_CUP(now.round), JSON.stringify(roll("5d6").groups[0].results));
      drawTavern();
    }));
    box.replaceChildren(...head, row, element("p", "fineprint", "Only you see your dice."));
    return;
  }
  const hand = cupHand(cup);
  for (let claim = 1; claim <= 5; claim++) {
    const over = Math.max(0, claim - hand.count);
    row.append(button("Claim " + NUMBER_WORDS[claim] + (over ? " (bluff, DC " + bluffDc(over) + ")" : ""), () => {
      const result = roll(expression);
      const judged = judgeClaim(claim, hand.count, result.total, result.natural);
      tavernPlay(index, tavernEntry("liar", now.round, { total: result.total, natural: result.natural, claim, face: hand.face, caught: judged.caught }),
        judged.caught ? "🙈 Caught bluffing! (Deception " + result.total + ")" : over ? "😏 They bought it! (Deception " + result.total + ")" : "🎲 An honest claim: " + claim + ".");
    }, over ? "ghost" : "chip"));
  }
  box.replaceChildren(...head, element("p", "tavern-cup", cup.map(face => DIE_FACES[face] ?? "").join(" ")),
    element("p", "fineprint", "Your best: " + NUMBER_WORDS[hand.count] + " " + hand.face + (hand.count === 1 ? "" : "s") + ". Claim more and your Deception (" + signedBonus(bonus) + ") has to sell it; caught means 0."), row);
}
// The TV: the game, the pot and every score, while it's open.
function drawTavernBoard() {
  const now = tavernState();
  const open = Boolean(now?.open);
  $("board-tavern").hidden = !open;
  if (!open) return;
  setText("board-tavern-game", now.game.icon + " " + now.game.name);
  setText("board-tavern-pot", now.stake ? now.pot + " gp on the line (" + now.stake + " a head)" : "For bragging rights");
  const list = $("board-tavern-scores");
  const key = now.entries.map(entry => entry.id + ":" + entry.score).join(",") + "|" + now.top;
  if (list.dataset.key !== key) {
    list.dataset.key = key;
    list.replaceChildren(...now.entries.map(entry => {
      const lead = now.entries.length > 1 && entry.score === now.top;
      const item = element("li", lead ? "is-lead" : "", "");
      const shown = now.game.key === "liar" ? entry.text.replace(/^🍺 [^:]+: /u, "").replace(/: \d+ \(Deception.*$/u, "") : "";
      item.append(element("span", "tavern-name", (lead ? "👑 " : "") + entry.name.replace(/^The /, "")),
        element("span", "tavern-detail", shown), element("b", "tavern-score", String(entry.score)));
      return item;
    }));
  }
  setText("board-tavern-hint", now.entries.length ? now.entries.length + " in. Play on your phone." : "Play on your phone.");
}

// ── Camp between sessions: the DM makes camp at the end of a night, each
// hero spends two evenings from their phone (rest, train, buy, chase a
// rumor), the TV shows the campfire, and breaking camp opens the next night.
// The rules are in encounter.js (campNow and friends). No Claude call of its
// own and no database change. ──
const campState = () => {
  if (!votePlay()) return null;
  tavernCatchUp();
  const { scenes, actions } = tavernLists();
  return campNow(scenes, actions, partyNames());
};
let campBusy = false;
const heroShort = name => String(name).replace(/^The /, "");
function drawCampHost() {
  const now = campState();
  const open = Boolean(now?.open);
  $("camp-form").hidden = open || !votePlay();
  $("camp-live").hidden = !open;
  $("camp-keep-row").hidden = !backend.keepOpen || typeof state?.keep !== "boolean" || state.keep;
  if (!votePlay()) setText("camp-status", "Camp needs story posts at this table.");
  if (!open) return;
  const spent = now.heroes.reduce((sum, hero) => sum + hero.evenings.length, 0);
  setText("camp-now", "🏕️ Camped at " + now.place + ": " + spent + " of " + now.heroes.length * CAMP_EVENINGS + " evenings spent.");
  // Without the AI DM, the rumors are the host's to pay off.
  const pays = { solid: "give them something true and useful", half: "give them half of it", shaky: "it may be wrong: your call" };
  renderInto($("camp-list"), now.heroes.map(hero => element("li", "", heroShort(hero.name) + ": " + (hero.evenings.length
    ? hero.evenings.map(evening => evening.text + (evening.act === "rumor" && !aiDmEnabled() ? " (" + pays[evening.grade] + ")" : "")).join("; ") : "by the fire"))));
  $("camp-break").disabled = campBusy;
}
$("camp").ontoggle = () => {
  if (!$("camp").open) return;
  if (!$("camp-place").value) $("camp-place").value = cleanPlaces(journal?.places).filter(place => place.shown).at(-1)?.name?.slice(0, 40) ?? "";
  drawCampHost();
};
$("camp-form").onsubmit = async event => {
  event.preventDefault();
  if (campBusy || !votePlay()) return;
  if (state.combat) { $("camp-status").textContent = "Finish the fight first, then make camp."; return; }
  campBusy = true;
  try {
    const keep = !$("camp-keep-row").hidden && $("camp-keep").checked;
    await backend.postScene(room, campScene($("camp-place").value));
    let kept = "";
    if (keep) kept = await backend.keepOpen(room, true).then(() => { state.keep = true; return " This table stays open until you end it."; }, () => " Couldn't keep the table open: tick Keep this table open at the bottom of this tab.");
    $("camp-status").textContent = "🏕️ Camp is on the TV. Everyone has two evenings to spend on their phone." + kept;
    $("camp-place").value = "";
    markTonight("camp", true);
    await sync();
  } catch (error) {
    $("camp-status").textContent = error.message;
  } finally {
    campBusy = false;
    drawCampHost();
  }
};
$("camp-break").onclick = async () => {
  if (campBusy || !campState()?.open) return;
  campBusy = true;
  $("camp-break").disabled = true;
  try {
    // From the whole session, read now: every evening counts, and another
    // screen may have broken camp already.
    await tavernLoad();
    const { scenes, actions } = tavernLists();
    const now = campNow(scenes, actions, partyNames());
    if (!now?.open) { $("camp-status").textContent = "🌅 Camp was already broken."; await sync(true); return; }
    await backend.postScene(room, campBreakScene(now).slice(0, 1400));
    $("camp-status").textContent = "🌅 Camp breaks. A new night begins.";
    await sync(true);
    // The AI DM opens the night on what everyone did (campLines).
    if (aiDmEnabled() && !state.combat && !campState()?.open) await aiDmTurn("", "🌅 Opened the new night from the camp.");
  } catch (error) {
    $("camp-status").textContent = error.message;
  } finally {
    campBusy = false;
    drawCampHost();
  }
};
// What this player is picking in the camp card: null, "train", "shop" or "rumor".
let campPick = null;
let campCart = new Set();
let campTopic = "";
// A fresh read of the table after a post (not sync(), which skips while
// another refresh runs): what `read` finds in it, tried a few times.
async function afterPost(read) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise(resolve => setTimeout(resolve, 700));
    const fresh = await backend.room(room).catch(() => null);
    const found = fresh ? read(fresh) : null;
    if (found) return found;
  }
  return null;
}
async function campSpend(text, pop, after = null) {
  if (campBusy) return; // a double tap spends one evening
  const index = myIndex();
  campBusy = true;
  drawCamp();
  try {
    await backend.postAction(room, index, text);
    // Another device may have spent the last evening a moment earlier: only
    // an evening the table counts does anything (null: couldn't ask).
    const counted = await afterPost(fresh => {
      const whole = tavernLog.room === room;
      const now = campNow(whole ? byId(mergeById(tavernLog.scenes, fresh.scenes ?? [])) : fresh.scenes ?? [], whole ? mergeById(tavernLog.actions, fresh.actions ?? []) : fresh.actions ?? [], partyNames());
      const evenings = now?.heroes.find(hero => hero.name === partyName(index))?.evenings ?? [];
      return evenings.some(evening => evening.text === campDeed(text)) ? "yes" : evenings.length >= CAMP_EVENINGS || !now?.open ? "no" : null;
    });
    if (counted === "yes") { after?.(index); navigator.vibrate?.(25); statusPop(pop, "gold", true); }
    else statusPop(counted === "no" ? "🏕️ That evening was already spent on another device." : "🏕️ Couldn't confirm that evening with the table. Check your camp card in a moment.", "down", true);
    campPick = null; campCart = new Set(); campTopic = "";
    await sync(true);
  } catch (error) {
    statusPop("Your evening didn't go in: " + error.message, "down", true);
  } finally {
    campBusy = false;
    drawCamp();
  }
}
function drawCamp() {
  const box = $("camp-play");
  const now = campState();
  const index = myIndex();
  const me = index !== null ? partyName(index) : null;
  const hero = now?.heroes.find(entry => entry.name === me) ?? null;
  const show = Boolean(now?.open && hero && playsHere() && !state.combat);
  box.hidden = !show;
  if (!show) { box.dataset.key = ""; return; }
  const member = state.party[index];
  const sheet = sheets[me] ?? {};
  const gold = campGold(member.moves, hero.evenings);
  const topics = campRumors(journal);
  const key = JSON.stringify([now.camp, me, hero.evenings.map(evening => evening.id), gold, trainedSkills(member.moves), campPick, [...campCart], campTopic, campBusy, topics, Boolean(sheet.skills?.length)]);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const button = (label, onclick, className = "cta") => {
    const item = element("button", className, label);
    item.type = "button";
    item.disabled = campBusy;
    item.onclick = onclick;
    return item;
  };
  const parts = [element("p", "eyebrow gold", "🏕️ CAMP · " + now.place.toUpperCase())];
  if (hero.evenings.length) {
    const done = element("ul", "camp-done", "");
    done.append(...hero.evenings.map((evening, at) => element("li", "", "✓ Evening " + (at + 1) + ": " + evening.text)));
    parts.push(done);
  }
  if (!hero.left) {
    parts.push(element("p", "tavern-mine", "Both evenings are spent. See you at the next game."));
    if (hero.evenings.some(evening => ["train", "shop"].includes(evening.act) && Number(evening.id) > readInventory(member.moves).upto)) parts.push(element("p", "fineprint", "What you trained or bought goes on your sheet when the DM's phone is next open."));
    box.replaceChildren(...parts);
    return;
  }
  const back = button("← Something else", () => { campPick = null; drawCamp(); }, "quiet");
  parts.push(element("p", "", hero.left === CAMP_EVENINGS ? "You have two quiet evenings before the next game. How does " + heroShort(me) + " spend the first?" : "One more evening. What now?"));
  if (!campPick) {
    const rested = hero.evenings.some(evening => evening.act === "rest");
    const level = Math.max(1, Math.min(20, roleLevel(member.role) ?? 1));
    const act = (icon, name, line, onclick, off = false) => {
      const item = button("", onclick, "camp-act");
      item.disabled = campBusy || off;
      item.append(element("b", "", icon + " " + name), element("small", "", line));
      return item;
    };
    const acts = element("div", "camp-acts", "");
    acts.append(
      act("🛌", "Rest", rested ? "You've already slept well." : "Full hit points, everything back, and " + level + " temporary HP.", () => campSpend(campPost("rest", now.camp, { temp: level }), "🛌 A proper night's sleep. You're ready.", at => campRest(at, level)), rested),
      act("🎯", "Train", "Pick a skill: +1d4 on one roll next time.", () => { campPick = "train"; drawCamp(); }),
      act("🛒", "Trader", "A cart stopped by. You have " + gold + " gp.", () => { campPick = "shop"; drawCamp(); }),
      act("👂", "Rumor", "Ask around and roll for a lead.", () => { campPick = "rumor"; drawCamp(); }));
    box.replaceChildren(...parts, acts);
    return;
  }
  if (campPick === "train") {
    const known = [...trainedSkills(member.moves), ...hero.evenings.filter(evening => evening.act === "train").map(evening => evening.skill)].map(skill => skill.toLowerCase());
    const skills = (sheet.skills?.length ? sheet.skills.map(([name, , value]) => [name, name + " " + value]) : SKILLS.map(([name]) => [name, name])).filter(([name]) => !known.includes(name.toLowerCase()));
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Which skill");
    select.append(...skills.map(([name, label]) => new Option(label, name)));
    box.replaceChildren(...parts, element("p", "", "🎯 Which skill do you practice? Next time you roll it, tap the training die in the dice tray for +1d4. It works once."), select,
      button("Train", () => campSpend(campPost("train", now.camp, { skill: select.value }), "🎯 " + select.value + " trained: +1d4 on one roll.")), back);
    return;
  }
  if (campPick === "shop") {
    const goods = campGoods(now.camp);
    const cost = campPrice([...campCart]);
    const list = element("div", "camp-goods", "");
    list.append(...goods.map(good => {
      const row = element("label", "camp-good", "");
      const tick = document.createElement("input");
      tick.type = "checkbox";
      tick.checked = campCart.has(good.name);
      tick.disabled = campBusy || (!tick.checked && (campCart.size >= CAMP_BUY_MAX || cost + good.gold > gold));
      tick.onchange = () => { if (tick.checked) campCart.add(good.name); else campCart.delete(good.name); drawCamp(); };
      const text = element("span", "", "");
      text.append(element("b", "", good.name), element("small", "", good.detail));
      row.append(tick, text, element("em", "", good.gold + " gp"));
      return row;
    }));
    const buy = button(campCart.size ? "Buy for " + cost + " gp" : "Pick something", () => campSpend(campPost("shop", now.camp, { items: [...campCart] }), "🛒 Bought. The DM's phone puts it on your sheet."));
    buy.disabled = campBusy || !campCart.size || cost > gold;
    box.replaceChildren(...parts, element("p", "", "🛒 The trader's cart. You have " + gold + " gp."), list, buy, back);
    return;
  }
  const topicRow = element("div", "chip-row", "");
  topicRow.append(...topics.map(topic => button(topic, () => { campTopic = topic; drawCamp(); }, "chip" + (campTopic === topic ? " is-on" : ""))));
  const askRow = element("div", "chip-row", "");
  if (campTopic) askRow.append(...CAMP_ASKS.map(ask => {
    const bonus = rollAskBonus({ kind: "skill", roll: ask.skill, ...ask }, sheet) ?? 0;
    return button(ask.label + " (" + ask.skill + " " + signedBonus(bonus) + ")", () => {
      const result = roll("d20" + (bonus >= 0 ? "+" : "-") + Math.abs(bonus));
      campSpend(campPost("rumor", now.camp, { topic: campTopic, skill: ask.skill, total: result.total }), "👂 You rolled " + result.total + ": " + RUMOR_WORDS[rumorGrade(result.total)] + ".");
    });
  }));
  box.replaceChildren(...parts, element("p", "", campTopic ? "👂 How do you go about it?" : "👂 What do you ask about?"), topicRow, ...(campTopic ? [askRow, element("p", "fineprint", "15 or more is a solid lead, 10 or more is half the story. The DM tells you what you heard when you play again.")] : []), back);
}
// A night's sleep: what a long rest gives, and a few temporary HP on top.
function campRest(index, temp) {
  const sheet = sheets[partyName(index)];
  if (sheet) writeRes(index, restResources(sheet, readRes(index), "long"));
  const record = hpRecord(index);
  if (record) saveHp(index, { hp: record.max, max: record.max, temp: Math.max(temp, record.temp ?? 0), ac: record.ac }, document.createElement("p"));
}
// The TV: the campfire with everyone around it, until camp breaks or a fight starts.
function drawCampBoard() {
  if (!boardMode) return;
  const now = campState();
  const open = Boolean(now?.open) && !state.combat;
  $("board-camp").hidden = !open;
  document.body.classList.toggle("board-camp-on", open);
  if (!open) return;
  const spent = now.heroes.reduce((sum, hero) => sum + hero.evenings.length, 0);
  setText("board-camp-place", now.place);
  setText("board-camp-count", spent + " of " + now.heroes.length * CAMP_EVENINGS + " evenings spent");
  const nodes = now.heroes.map(hero => {
    const item = element("li", hero.evenings.length ? "" : "is-idle", "");
    const crest = document.createElement("img");
    crest.alt = "";
    crest.src = "art/crests/" + crestFor(state.party.find(member => member.name === hero.name)) + ".svg";
    const last = hero.evenings.at(-1);
    item.append(crest, element("b", "", heroShort(hero.name)), element("span", "", last ? last.text.charAt(0).toUpperCase() + last.text.slice(1) : "By the fire"));
    return item;
  });
  // Half on each side, the fire between them.
  nodes.splice(Math.ceil(nodes.length / 2), 0, element("li", "camp-gap", ""));
  renderInto($("board-camp-heroes"), nodes);
}
// A training die from camp, in the dice tray: when the roll is the trained
// skill, one tap rolls the d4 onto it and takes the die off the sheet.
function trainingFor() {
  const index = myIndex();
  if (index === null || !votePlay() || dice.locked || dice.trained || !singleD20()) return "";
  const what = dice.label + " " + $("dice-for-text").value;
  const upto = readInventory(state.party[index]?.moves).upto;
  return trainedSkills(state.party[index]?.moves).find(skill => new RegExp("\\b" + skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(what)
    && !trainingSpender(state.actions, partyName(index), skill, upto)) ?? "";
}
function drawTrainingDie() {
  const skill = trainingFor();
  $("dice-training").hidden = !skill;
  if (skill) setText("dice-training", "🎯 Use your " + skill + " training die (+1d4)");
}
$("dice-training").onclick = async () => {
  const skill = trainingFor();
  if (!skill) { drawTrainingDie(); return; }
  $("dice-training").disabled = true;
  const rollId = dice.rollId;
  const index = myIndex();
  const { upto } = readInventory(state.party[index]?.moves);
  try {
    // Two devices can both still show the die: the d4 goes to the first use
    // the table has (as Inspiration does).
    const tag = Math.random().toString(36).slice(2, 8).padEnd(4, "0");
    await backend.postAction(room, index, trainingUse(skill, tag));
    const spender = await afterPost(fresh => trainingSpender(fresh.actions, partyName(index), skill, upto));
    sync();
    if (spender?.tag !== tag) {
      statusPop(spender ? "🎯 That training die was already used on another device, so this roll is normal." : "🎯 Couldn't confirm the training die with the table, so this roll is normal.", "down", true);
      return;
    }
    if (rollId !== dice.rollId) return;
    // Onto the modifier, so a natural 20 or 1 still counts as one.
    const extra = roll("1d4").total;
    const bonus = (parseDice($("dice-expression").value.trim() || "d20")?.modifier ?? 0) + extra;
    dice.pool = {};
    dice.trained = true;
    $("dice-expression").value = withBonus(bonus);
    $("dice-label").textContent = (dice.label ? dice.label + " · " : "") + withBonus(bonus) + " (trained +" + extra + ")";
    previewDice();
    statusPop("🎯 Training pays off: +" + extra + " on this roll.", "gold", true);
  } catch (error) {
    statusPop("Couldn't use the training die: " + error.message, "down", true);
  } finally {
    $("dice-training").disabled = false;
    drawTrainingDie();
  }
};

// ── The DM's line for a natural 20 or 1 (host's phone): Claude writes one
// sentence and it's posted under that character as "🎬 …", which the TV puts
// on the cinematic. One at a time, at most FLOURISH_TABLE_LIMIT a table and one
// every FLOURISH_GAP; the TV's own lines cover the rest. ──
const FLOURISH_KEY = () => "dnd-flourish:" + room;
// Off until the host ticks it: nothing goes to Claude without being asked for.
const flourishOn = () => storage.get(FLOURISH_KEY()) === "1";
let flourishSeen = null;
let flourishBusy = false;
function drawFlourish() {
  $("flourish-on").checked = flourishOn();
  $("flourish-on").disabled = !state?.ai || !backend.dmAsk;
  const used = Number(storage.get(FLOURISH_KEY() + ":count") ?? 0);
  setText("flourish-status", !state?.ai || !backend.dmAsk ? "Claude is off at this table, so the TV uses its own lines." : used ? used + " of " + FLOURISH_TABLE_LIMIT + " Claude lines used at this table." : "");
}
$("flourish-on").onchange = () => { storage.set(FLOURISH_KEY(), $("flourish-on").checked ? "1" : "0"); drawFlourish(); };
async function writeFlourishes(fresh) {
  if (!Array.isArray(fresh.actions)) return;
  const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
  // Rolls from before this phone opened the table keep the TV's own lines.
  if (flourishSeen === null) { flourishSeen = newest; return; }
  const fresh20s = fresh.actions.filter(action => Number(action.id) > flourishSeen && naturalRoll(action.name, action.text) && Date.now() - Number(action.created) < 60000)
    .sort((a, b) => a.id - b.id);
  flourishSeen = Math.max(flourishSeen, newest);
  const action = fresh20s[0];
  const used = Number(storage.get(FLOURISH_KEY() + ":count") ?? 0);
  const last = Number(storage.get(FLOURISH_KEY() + ":at") ?? 0);
  if (!action || flourishBusy || !flourishOn() || !fresh.ai || !backend.dmAsk || used >= FLOURISH_TABLE_LIMIT || Date.now() - last < FLOURISH_GAP) return;
  const index = (fresh.party ?? []).findIndex(member => member.name === action.name);
  if (index < 0) return;
  flourishBusy = true;
  storage.set(FLOURISH_KEY() + ":at", String(Date.now()));
  try {
    const { line } = await backend.dmAsk(room, "flourish", flourishPrompt(naturalRoll(action.name, action.text), sceneText(sceneFor(fresh.scenes, action.name))));
    if (!line) return;
    storage.set(FLOURISH_KEY() + ":count", String(used + 1));
    await backend.postAction(room, index, (FLOURISH + line).slice(0, ACTION_MAX));
  } catch (error) {
    // Another of the host's screens asked first, or Claude is busy: the TV's line stands.
    if (error.status !== 429 && error.status !== 409) $("flourish-status").textContent = "Couldn't write a line: " + error.message;
  } finally {
    flourishBusy = false;
    drawFlourish();
  }
}

// ── Give loot (DM): onto the sheet, and "🎒 found …" to the story, which the
// TV opens like a chest and the player's phone reveals. ──
function drawLootForm() {
  const to = $("loot-to");
  const names = (state?.party ?? []).map(member => member.name);
  if (JSON.stringify([...to.options].map(option => option.value)) !== JSON.stringify(names)) {
    const picked = to.value;
    to.replaceChildren(...names.map(name => new Option(name.replace(/^The /, ""), name)));
    if (names.includes(picked)) to.value = picked;
  }
  if (!$("loot-rarity").options.length) $("loot-rarity").replaceChildren(new Option("Rarity: guess from the item", ""), ...RARITIES.map(entry => new Option(entry.label, entry.key)));
}
$("loot").ontoggle = () => { if ($("loot").open) drawLootForm(); };
$("loot-form").onsubmit = async event => {
  event.preventDefault();
  drawLootForm();
  const item = $("loot-item").value.replace(/\s+/g, " ").trim();
  if (!item || !$("loot-to").value) return;
  const button = event.submitter;
  button.disabled = true;
  $("loot-status").textContent = "Giving it…";
  try {
    await aiDmLoot([{ character: $("loot-to").value, item, detail: lootDetail($("loot-rarity").value, $("loot-detail").value) }], note => { $("loot-status").textContent = note.replace(/ \(A new campaign table.*\)/, ""); });
    if (/^🎒 Loot added/.test($("loot-status").textContent)) $("loot-item").value = $("loot-detail").value = "";
    sync();
  } finally {
    button.disabled = false;
  }
};

// ── Boss entrance (DM): a walkout for the big bad, posted as an update the
// TV plays as a title card with a music sting. A boss joining a fight is
// offered one (once per boss); with the AI DM it plays by itself. ──
const BOSS_KEY = () => "dnd-boss:" + room;
const bossAutoOn = () => storage.get(BOSS_KEY() + ":auto") !== "0";
let bossSalt = 0;
let bossSeeded = false;
function drawBossForm() {
  const names = [...new Set([...bossCandidates(enemies).map(entry => entry.name), ...enemies.map(enemy => String(enemy.name ?? "").replace(/ \d+$/, ""))])].filter(Boolean);
  if ($("boss-names").dataset.names !== JSON.stringify(names)) {
    $("boss-names").dataset.names = JSON.stringify(names);
    $("boss-names").replaceChildren(...names.map(name => new Option(name)));
  }
  $("boss-auto").checked = bossAutoOn();
}
$("boss").ontoggle = () => { if ($("boss").open) drawBossForm(); };
$("boss-auto").onchange = () => storage.set(BOSS_KEY() + ":auto", $("boss-auto").checked ? "1" : "0");
$("boss-title-pick").onclick = () => {
  const name = $("boss-name").value.trim();
  if (!name) { $("boss-status").textContent = "Name the boss first."; return; }
  $("boss-title").value = bossTitle(name, bossSalt++);
};
async function playBoss(boss, note = text => { $("boss-status").textContent = text; }) {
  const text = bossScene(boss);
  if (!text) { note("Name the boss first."); return false; }
  try {
    await backend.postScene(room, text);
    note("👑 " + boss.name + "'s entrance is playing on the TV board.");
    sync();
    return true;
  } catch (error) {
    note(error.message);
    return false;
  }
}
$("boss-form").onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    if (await playBoss({ name: $("boss-name").value, title: $("boss-title").value, line: $("boss-line").value })) $("boss-line").value = "";
  } finally {
    button.disabled = false;
  }
};
// A boss that has just joined the fight (by id, so a rematch gets a new one).
function checkBosses() {
  if (!isHost || !encounterLoaded) return;
  const candidates = bossCandidates(enemies);
  const introduced = new Set(readJson(BOSS_KEY(), []));
  // Bosses already here when this phone opened the table had their moment.
  if (!bossSeeded) {
    bossSeeded = true;
    storage.set(BOSS_KEY(), JSON.stringify([...new Set([...introduced, ...candidates.map(entry => entry.id)])].slice(-40)));
    return;
  }
  const fresh = state?.combat ? candidates.filter(entry => !introduced.has(entry.id)) : [];
  if (!fresh.length) return;
  // One entrance per refresh: only that boss is marked, so the next one gets
  // its own moment on the next refresh rather than being skipped.
  const boss = fresh[0];
  storage.set(BOSS_KEY(), JSON.stringify([...introduced, boss.id].slice(-40)));
  if (aiDmEnabled() && bossAutoOn()) {
    playBoss({ name: boss.name, title: bossTitle(boss.name) }, aiDmLog);
    return;
  }
  $("boss-name").value = boss.name;
  if (!$("boss-title").value.trim()) $("boss-title").value = bossTitle(boss.name);
  statusPop("👑 " + boss.name + " looks like a boss. Open 👑 Boss entrance to give them a walkout on the TV.", "gold", true);
}

// ── The haggling merchant (DM): a stall the players haggle at out loud. The
// app moves the price by each Charisma roll; the merchant answers in their
// own voice (Claude's line when allowed, inside its own cap, else ours). ──
const SHOP_KEY = () => "dnd-shop:" + room;
const shopAiOn = () => storage.get(SHOP_KEY() + ":ai") !== "0";
const shopUsed = () => Number(storage.get(SHOP_KEY() + ":count") ?? 0);
let shopSalt = Math.floor(Math.random() * 100);
const shopStall = () => readJson(SHOP_KEY(), null);
let shopBusy = false;
function drawShop() {
  const mood = $("shop-mood");
  if (!mood.options.length) mood.replaceChildren(...MERCHANT_MOODS.map(entry => new Option(entry.label + " (DC " + entry.dc + ")", entry.key)));
  const claude = Boolean(state?.ai) && Boolean(backend.dmAsk);
  $("shop-ai").checked = shopAiOn();
  $("shop-ai").disabled = !claude;
  const names = (state?.party ?? []).map(member => member.name);
  if ($("shop-who").dataset.names !== JSON.stringify(names)) {
    const kept = $("shop-who").value;
    $("shop-who").dataset.names = JSON.stringify(names);
    $("shop-who").replaceChildren(...names.map(name => new Option(name.replace(/^The /, ""), name)));
    if (names.includes(kept)) $("shop-who").value = kept;
  }
  const stall = shopStall();
  $("shop-form").hidden = Boolean(stall);
  $("shop-haggle").hidden = !stall;
  if (stall) {
    $("shop-deal").textContent = "🛒 " + stall.name + ": " + stall.item + " at " + gp(stall.price) + " (list " + gp(stall.list) + ")" + (stall.patience <= 0 ? ", final price" : ", patience " + "●".repeat(stall.patience) + "○".repeat(PATIENCE - stall.patience));
    $("shop-go").disabled = stall.patience <= 0 || shopBusy;
    $("shop-sold").disabled = $("shop-close").disabled = shopBusy;
    fillShopRoll();
  }
  if (!$("shop-status").dataset.busy) setText("shop-status", !claude ? "Claude is off at this table, so the merchant uses built-in lines." : shopUsed() ? shopUsed() + " of " + MERCHANT_TABLE_LIMIT + " Claude merchant lines used at this table." : "");
}
// The haggler's newest Charisma roll fills the boxes (once per roll).
function fillShopRoll() {
  const found = haggleRoll(state?.actions, $("shop-who").value);
  const key = found ? $("shop-who").value + ":" + found.total + ":" + found.natural : "";
  if (!found || $("shop-roll").dataset.filled === key) return;
  $("shop-roll").dataset.filled = key;
  $("shop-roll").value = found.total;
  $("shop-nat").value = found.natural;
}
$("shop").ontoggle = () => { if ($("shop").open) drawShop(); };
$("shop-ai").onchange = () => storage.set(SHOP_KEY() + ":ai", $("shop-ai").checked ? "1" : "0");
$("shop-who").onchange = () => { $("shop-roll").dataset.filled = ""; $("shop-roll").value = $("shop-nat").value = ""; fillShopRoll(); };
$("shop-name-pick").onclick = () => { $("shop-name").value = merchantName(shopSalt++); };
// The merchant's words: Claude's (one short line, on the cheap model, under
// its own cap) when the host lets it, else one of ours.
async function merchantSays(stall, step, before, who = "", said = "") {
  const ours = merchantLine(step, stall.item, stall.price, stall.name + stall.price + who + Date.now());
  if (!shopAiOn() || !state?.ai || !backend.dmAsk || shopUsed() >= MERCHANT_TABLE_LIMIT) return ours;
  try {
    const { line } = await backend.dmAsk(room, "merchant", merchantPrompt({ name: stall.name, mood: stall.mood, item: stall.item, before, after: stall.price, step, who, said }));
    if (!line) return ours;
    storage.set(SHOP_KEY() + ":count", String(shopUsed() + 1));
    return line;
  } catch {
    return ours;
  }
}
// One merchant request at a time: a second tap waits for the first to post.
async function shopPost(work) {
  if (shopBusy) return;
  shopBusy = true;
  $("shop-status").dataset.busy = "1";
  for (const button of $("shop").querySelectorAll("button")) button.disabled = true;
  $("shop-status").textContent = "The merchant is thinking…";
  try {
    $("shop-status").textContent = await work();
    sync();
  } catch (error) {
    $("shop-status").textContent = error.message;
  } finally {
    shopBusy = false;
    delete $("shop-status").dataset.busy;
    for (const button of $("shop").querySelectorAll("button")) button.disabled = false;
    drawShop();
  }
}
$("shop-form").onsubmit = event => {
  event.preventDefault();
  const list = Number($("shop-price").value);
  const item = $("shop-item").value.replace(/\s+/g, " ").trim();
  if (!item || !(list >= 1)) { $("shop-status").textContent = "Give the item and its list price."; return; }
  const stall = { name: $("shop-name").value.trim() || merchantName(shopSalt++), mood: $("shop-mood").value, item, ...newDeal(list) };
  shopPost(async () => {
    const line = await merchantSays(stall, "open", stall.price);
    await backend.postScene(room, merchantScene(stall.name, line, stall.item, stall.price));
    storage.set(SHOP_KEY(), JSON.stringify(stall));
    return "🛒 " + stall.name + "'s stall is open on the TV. Have a player roll Persuasion, Deception or Intimidation, then tap Haggle.";
  });
};
$("shop-go").onclick = () => {
  if (shopBusy) return;
  const stall = shopStall();
  const total = $("shop-roll").value.trim();
  if (!stall) return;
  if (!total) { $("shop-status").textContent = "Enter their roll total first."; return; }
  const who = $("shop-who").value;
  const natural = Number($("shop-nat").value) || null;
  const { deal, step } = haggle(stall, Number(total), natural, merchantMood(stall.mood).dc);
  const before = stall.price;
  const next = { ...stall, ...deal };
  shopPost(async () => {
    const line = await merchantSays(next, step, before, who, $("shop-pitch").value);
    await backend.postScene(room, merchantScene(next.name, line, next.item, next.price));
    storage.set(SHOP_KEY(), JSON.stringify(next));
    $("shop-pitch").value = "";
    return (next.price < before ? "Down to " : next.price > before ? "Up to " : "Still ") + gp(next.price) + (step === "final" ? ". That's the final price." : ".");
  });
};
$("shop-sold").onclick = () => {
  const stall = shopStall();
  if (!stall) return;
  shopPost(async () => {
    await backend.postScene(room, dealScene($("shop-who").value || "The party", stall.item, stall.name, stall.price));
    storage.remove(SHOP_KEY());
    return "🤝 Sold for " + gp(stall.price) + ". Take the gold off their sheet and add the item.";
  });
};
$("shop-close").onclick = () => {
  if (shopBusy) return;
  storage.remove(SHOP_KEY());
  $("shop-status").textContent = "The stall is closed.";
  drawShop();
};

// ── Talk to an NPC (DM): a player talks to an NPC out loud and the NPC
// answers in character. The host's phone hears it (the browser's own speech
// recognition, free); Claude writes the answer on the cheap model, inside its
// own cap; the answer is posted, so the TV reads it in the NPC's own voice and
// the story keeps it. The talk so far stays on this phone, per NPC. ──
const NPC_KEY = () => "dnd-npc:" + room;
const npcUsed = () => Number(storage.get(NPC_KEY() + ":count") ?? 0);
const npcTalkKey = name => NPC_KEY() + ":talk:" + String(name).replace(/\s+/g, " ").trim().toLowerCase();
const npcTalk = name => { const talk = readJson(npcTalkKey(name), []); return Array.isArray(talk) ? talk : []; };
const npcName = () => $("npc-name").value.replace(/\s+/g, " ").trim();
const npcJournal = name => (journal?.npcs ?? []).find(entry => entry.name.trim().toLowerCase() === String(name).trim().toLowerCase()) ?? null;
const NPC_WHO_HINT = "Who they are (optional): nervous, hiding a smuggler in the cellar";
let npcBusy = false;
let npcHearing = null; // the recognition while this panel listens to a player
let npcNote = ""; // the last outcome, kept on screen until the next ask
function drawNpc() {
  const claude = Boolean(state?.ai) && Boolean(backend.dmAsk);
  const known = (journal?.npcs ?? []).map(entry => entry.name);
  if ($("npc-known").dataset.names !== JSON.stringify(known)) {
    $("npc-known").dataset.names = JSON.stringify(known);
    $("npc-known").replaceChildren(...known.map(name => new Option(name)));
  }
  const names = (state?.party ?? []).map(member => member.name);
  if ($("npc-speaker").dataset.names !== JSON.stringify(names)) {
    const kept = $("npc-speaker").value;
    $("npc-speaker").dataset.names = JSON.stringify(names);
    $("npc-speaker").replaceChildren(...names.map(name => new Option(name.replace(/^The /, ""), name)));
    if (names.includes(kept)) $("npc-speaker").value = kept;
  }
  const entry = npcJournal(npcName());
  $("npc-who").placeholder = entry?.note ? "Who they are (the journal says: " + entry.note.slice(0, 80) + ")" : NPC_WHO_HINT;
  $("npc-mic").hidden = !(isSecureContext && (window.SpeechRecognition || window.webkitSpeechRecognition));
  const out = !claude || npcUsed() >= NPC_TABLE_LIMIT;
  $("npc-go").disabled = out || npcBusy;
  $("npc-mic").disabled = out || (npcBusy && !npcHearing);
  $("npc-forget").disabled = npcBusy;
  if ($("npc-status").dataset.busy) return;
  const lines = npcName() ? npcTalk(npcName()).length : 0;
  setText("npc-status", npcNote || (!claude ? "Claude is off at this table, so NPCs can't answer here."
    : npcUsed() >= NPC_TABLE_LIMIT ? "This table has used its " + NPC_TABLE_LIMIT + " NPC answers."
    : [lines ? npcName() + " remembers the last " + lines + " lines of this talk." : "", npcUsed() ? npcUsed() + " of " + NPC_TABLE_LIMIT + " NPC answers used at this table." : ""].filter(Boolean).join(" ")));
}
$("npc").ontoggle = () => {
  if ($("npc").open) { drawNpc(); return; }
  if (npcHearing) { npcHearing.cancelled = true; try { npcHearing.abort(); } catch {} }
};
$("npc-name").oninput = () => { npcNote = ""; drawNpc(); };
$("npc-said").oninput = () => { npcNote = ""; };
$("npc-forget").onclick = () => {
  const name = npcName();
  if (!name) return;
  storage.remove(npcTalkKey(name));
  npcNote = name + " starts fresh and won't remember the talk so far.";
  drawNpc();
};
// 🎙️ Talk: hears one thing a player says, then asks for the answer. The DM's
// own listening (the mic that turns speech into updates) pauses meanwhile, so
// the player's words don't also become an update, and starts again after.
$("npc-mic").onclick = () => {
  if (npcHearing) { try { npcHearing.stop(); } catch {} return; }
  const Hear = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Hear || npcBusy) return;
  const name = npcName();
  if (!name) { npcNote = "Name the NPC first."; drawNpc(); $("npc-name").focus(); return; }
  const resume = listening;
  if (resume) stopMic();
  const speech = new Hear();
  npcHearing = speech;
  speech.lang = "en-US";
  speech.interimResults = true;
  speech.continuous = false;
  $("npc-said").value = "";
  npcNote = "";
  $("npc-mic").textContent = "⏹ Done";
  $("npc-status").dataset.busy = "1";
  $("npc-status").textContent = "Listening… " + ($("npc-speaker").value.replace(/^The /, "") || "Go ahead") + ", talk to " + name + ".";
  drawNpc();
  speech.onresult = event => {
    if (npcHearing !== speech) return;
    let heard = "";
    for (let index = 0; index < event.results.length; index += 1) heard += event.results[index][0].transcript + " ";
    $("npc-said").value = heard.replace(/\s+/g, " ").trim().slice(0, 300);
  };
  speech.onerror = event => {
    if (npcHearing !== speech || event.error === "aborted") return;
    npcNote = event.error === "no-speech" ? "Didn't catch that. Tap Talk and try again, or type it."
      : ["not-allowed", "service-not-allowed"].includes(event.error) ? "The browser blocked the mic. Allow microphone access for this site, or type what they say."
      : "The mic stopped (" + event.error + "). Type what they say instead.";
  };
  const done = () => {
    if (npcHearing !== speech) return;
    npcHearing = null;
    $("npc-mic").textContent = "🎙️ Talk";
    delete $("npc-status").dataset.busy;
    if (resume && !ended) startMic();
    if (!speech.cancelled && $("npc-said").value.trim()) { npcAsk(); return; }
    if (!speech.cancelled && !npcNote) npcNote = "Didn't catch that. Tap Talk and try again, or type it.";
    drawNpc();
  };
  speech.onend = done;
  try { speech.start(); } catch { npcNote = "The mic wouldn't start. Type what they say instead."; done(); }
};
$("npc-form").onsubmit = event => { event.preventDefault(); npcAsk(); };
// One answer at a time: the NPC's line from Claude, posted for the TV.
async function npcAsk() {
  if (npcBusy || npcHearing) return;
  const name = npcName();
  const said = $("npc-said").value.replace(/\s+/g, " ").trim();
  const speaker = $("npc-speaker").value;
  if (!name || !said) { npcNote = !name ? "Name the NPC first." : "Tap Talk, or type what they say."; drawNpc(); return; }
  if (!state?.ai || !backend.dmAsk || npcUsed() >= NPC_TABLE_LIMIT) { drawNpc(); return; }
  const entry = npcJournal(name);
  const talk = npcTalk(name);
  // The newest update everyone saw that isn't an NPC's answer, so a long talk
  // (or one with another NPC) keeps where the party is.
  const latest = [...(state.scenes ?? [])].reverse().find(scene => !sceneAudience(scene.text) && !parseNpcTalk(scene.text));
  npcBusy = true;
  npcNote = "";
  $("npc-status").dataset.busy = "1";
  $("npc-status").textContent = name + " is thinking…";
  drawNpc();
  try {
    const prompt = npcPrompt({
      name, who: $("npc-who").value, speaker, said, talk,
      known: entry ? [entry.note, entry.where ? "met at " + entry.where : ""].filter(Boolean).join("; ") : "",
      scene: latest ? plainSpeech(sceneText(latest)) : ""
    });
    const { line } = await backend.dmAsk(room, "npc", prompt);
    if (!line) throw new Error(name + " had nothing to say. Try again.");
    storage.set(NPC_KEY() + ":count", String(npcUsed() + 1));
    await backend.postScene(room, npcScene(name, speaker, line));
    storage.set(npcTalkKey(name), JSON.stringify(npcTalkAdd(talk, speaker, said, name, line)));
    $("npc-said").value = "";
    npcNote = "🗣️ " + name + " answered on the TV.";
    sync();
  } catch (error) {
    npcNote = error.message;
  } finally {
    npcBusy = false;
    delete $("npc-status").dataset.busy;
    drawNpc();
  }
}

// ── Riddle door (DM): a riddle on the TV with hints on a timer. The answer
// and the hints stay on this phone until they're needed. ──
const RIDDLE_KEY = () => "dnd-riddle:" + room;
let riddleSalt = Math.floor(Math.random() * RIDDLES.length);
let riddleBusy = false;
const riddleKept = () => readJson(RIDDLE_KEY(), null);
// The riddle this phone posted, if it's the one in play.
function riddleLive() {
  const kept = riddleKept();
  const now = riddleNow(state?.scenes ?? []);
  return kept && now && now.riddle === kept.riddle ? { kept, now } : null;
}
function drawRiddle() {
  const live = riddleLive();
  const open = live && live.now.solved === null;
  $("riddle-live").hidden = !open;
  if (open) {
    const left = live.kept.hints.length - live.now.hints.length;
    $("riddle-now").textContent = "🚪 On the TV. Answer: " + live.kept.answer + ". " + (left > 0 ? left + " hint" + (left > 1 ? "s" : "") + " to come" + (live.now.every ? ", the next one by itself" : "") + "." : "No hints left.");
    $("riddle-hint").disabled = left <= 0 || riddleBusy;
  }
}
function riddleDraft(found) {
  $("riddle-text").value = found.riddle;
  $("riddle-answer").value = found.answer;
  $("riddle-hints").value = (found.hints ?? []).join("\n");
  $("riddle-draft").hidden = false;
}
$("riddle").ontoggle = () => { if ($("riddle").open) drawRiddle(); };
$("riddle-builtin").onclick = () => { riddleDraft(builtInRiddle(riddleSalt++)); $("riddle-status").textContent = "A classic, ready to change if you like."; };
$("riddle-form").onsubmit = async event => {
  event.preventDefault();
  if (!state?.ai || !backend.dmAsk) { riddleDraft(builtInRiddle(riddleSalt++)); $("riddle-status").textContent = "Claude is off at this table, so here's a classic."; return; }
  const button = event.submitter;
  button.disabled = true;
  $("riddle-status").textContent = "Claude is writing a riddle for this scene…";
  try {
    riddleDraft(await backend.dmAsk(room, "riddle", riddlePrompt($("riddle-idea").value), dmTableState()));
    $("riddle-status").textContent = "Read it over, change anything, then put it on the TV.";
  } catch (error) {
    $("riddle-status").textContent = (error.status === 429 ? "Claude's busy (" + error.message + "). " : "Couldn't write one: " + error.message + " ") + "Try again, or use a classic.";
  } finally {
    button.disabled = false;
  }
};
$("riddle-post").onclick = async () => {
  const every = Number($("riddle-every").value);
  const text = riddleScene($("riddle-text").value, every);
  const answer = $("riddle-answer").value.replace(/\s+/g, " ").trim();
  if (!text || !answer) { $("riddle-status").textContent = "The riddle needs its words and an answer."; return; }
  $("riddle-post").disabled = true;
  try {
    await backend.postScene(room, text);
    const hints = $("riddle-hints").value.split("\n").map(line => line.trim()).filter(Boolean).slice(0, 5);
    storage.set(RIDDLE_KEY(), JSON.stringify({ riddle: riddleNow([{ id: 0, text }]).riddle, answer, hints }));
    $("riddle-draft").hidden = true;
    $("riddle-status").textContent = "🚪 The riddle is on the TV." + (every && hints.length ? " Hints come every " + every + " minute" + (every > 1 ? "s" : "") + " while your phone has the table open." : "");
    await sync();
  } catch (error) {
    $("riddle-status").textContent = error.message;
  } finally {
    $("riddle-post").disabled = false;
    drawRiddle();
  }
};
async function riddlePostNext(why) {
  const live = riddleLive();
  if (!live || live.now.solved !== null || riddleBusy) return;
  const hint = live.kept.hints[live.now.hints.length];
  if (!hint) return;
  riddleBusy = true;
  try {
    await backend.postScene(room, hintScene(live.now.hints.length + 1, hint));
    if (why) $("riddle-status").textContent = why;
    await sync();
  } catch (error) {
    $("riddle-status").textContent = error.message;
  } finally {
    riddleBusy = false;
    drawRiddle();
  }
}
async function riddleEnd(solved) {
  const live = riddleLive();
  if (!live) return;
  try {
    await backend.postScene(room, solvedScene(live.kept.answer, solved));
    storage.remove(RIDDLE_KEY());
    $("riddle-status").textContent = solved ? "🎉 The door swings open on the TV." : "The answer is on the TV.";
    await sync();
  } catch (error) {
    $("riddle-status").textContent = error.message;
  } finally {
    drawRiddle();
  }
}
$("riddle-hint").onclick = () => riddlePostNext("💡 Hint posted.");
$("riddle-solved").onclick = () => riddleEnd(true);
$("riddle-reveal").onclick = () => riddleEnd(false);
// The hint timer: the host's phone posts the next hint when it's due.
setInterval(() => {
  if (!isHost || !state || ended) return;
  const live = riddleLive();
  if (!live || live.now.solved !== null || !live.now.every) return;
  if (Date.now() - live.now.lastAt >= live.now.every * 60000) riddlePostNext("");
}, 5000);

// ── The bard's ballad (DM): a short song about tonight, from Claude when it's
// on (counted like the other DM tools) or built from the night's awards. ──
$("ballad-write").onclick = async () => {
  $("ballad-write").disabled = true;
  $("ballad-status").textContent = "Tuning the lute…";
  try {
    const log = backend.sessionLog ? await backend.sessionLog(room).catch(() => null) : null;
    const names = (state?.party ?? []).map(member => member.name);
    const awards = sessionStats(log?.actions ?? state?.actions ?? [], names).awards;
    let song = null;
    if (state?.ai && backend.dmAsk) {
      try {
        song = await backend.dmAsk(room, "ballad", balladPrompt(awards, $("ballad-idea").value), dmTableState());
      } catch (error) {
        $("ballad-status").textContent = "Claude couldn't write it (" + error.message + "), so here's the bard's own.";
      }
    }
    const fromClaude = Boolean(song?.lines?.length);
    if (!fromClaude) song = builtInBallad("", names, awards);
    $("ballad-title").value = song.title;
    $("ballad-lines").value = song.lines.join("\n");
    $("ballad-draft").hidden = false;
    if (fromClaude || !/couldn't/.test($("ballad-status").textContent)) $("ballad-status").textContent = (fromClaude ? "" : "Claude is off at this table, so the bard wrote one from tonight's awards. ") + "Read it over, then sing it on the TV.";
  } finally {
    $("ballad-write").disabled = false;
  }
};
$("ballad-post").onclick = async () => {
  const text = balladScene($("ballad-title").value, $("ballad-lines").value);
  if (!text) { $("ballad-status").textContent = "The ballad needs some lines."; return; }
  $("ballad-post").disabled = true;
  try {
    await backend.postScene(room, text);
    $("ballad-status").textContent = "🎶 The ballad is playing on the TV.";
    $("ballad-draft").hidden = true;
    sync();
  } catch (error) {
    $("ballad-status").textContent = error.message;
  } finally {
    $("ballad-post").disabled = false;
  }
};

$("chapter-post").onclick = async () => {
  const text = chapterPost($("chapter-title").value, $("chapter-line").value);
  if (!text) { $("chapter-status").textContent = "Give the chapter a title."; return; }
  $("chapter-post").disabled = true;
  try {
    await backend.postScene(room, text);
    $("chapter-status").textContent = "🎬 The title card is rolling on the TV.";
    $("chapter-title").value = $("chapter-line").value = "";
    sync();
  } catch (error) {
    $("chapter-status").textContent = error.message;
  } finally {
    $("chapter-post").disabled = false;
  }
};

$("credits-post").onclick = async () => {
  $("credits-post").disabled = true;
  try {
    await backend.postScene(room, creditsPost($("credits-title").value));
    $("credits-status").textContent = "🎞️ The credits are rolling on the TV.";
    $("credits-title").value = "";
    sync();
  } catch (error) {
    $("credits-status").textContent = error.message;
  } finally {
    $("credits-post").disabled = false;
  }
};

function statusPop(text, tone, mine = false, ms = 0) {
  const box = $("status-pops");
  while (box.children.length >= 3) box.firstElementChild.remove();
  const pop = element("button", "status-pop is-" + tone + (mine ? " is-mine" : ""), text);
  pop.type = "button";
  pop.setAttribute("aria-label", text + " (tap to dismiss)");
  pop.onclick = () => pop.remove();
  box.append(pop);
  if (mine && tone === "down") navigator.vibrate?.([120, 80, 120]);
  setTimeout(() => pop.remove(), ms || (tone === "down" ? 5000 : 3500));
}

// Your turn with a condition on: what it does, and a tap to clear it.
function drawTurnConditions(isMyTurn) {
  const active = Object.entries(activeConditions()).filter(([name]) => name !== "Concentrating");
  $("turn-conditions").hidden = !isMyTurn || !active.length;
  if ($("turn-conditions").hidden) return;
  $("turn-conditions").replaceChildren(...active.map(([name, level]) => {
    const { icon, text } = conditionByName[name];
    const item = document.createElement("li");
    const clear = element("button", "quiet", "Clear");
    clear.type = "button";
    clear.onclick = () => setCondition(name, 0).then(drawCombat);
    item.append(element("span", "", icon + " " + conditionLabel(name, level) + ": " + text), clear);
    return item;
  }));
}
function drawCombat() {
  drawHp();
  // Every table update, sit-out and roster change comes through here, and
  // drawEncounter (after the saved enemies load) ends here too.
  if (isHost && encounterLoaded) drawDifficulty();
  drawMap();
  drawEffects();
  drawFightLog();
  carryBless();
  drawHitReport();
  drawHitInbox();
  const combat = state?.combat;
  const available = Boolean(backend.combatSet) && !ended;
  document.body.classList.toggle("in-combat", Boolean(combat)); // shows the Attack-card links in Moves
  $("tab-combat").hidden = !combat;
  if (!combat && currentTab === "combat") showTab("scene");
  if (isHost) {
    $("enc-combat").hidden = !available || (!combat && !enemies.length);
    if (!armedButtons.has($("enc-combat"))) { // a pending "Tap again" keeps its question
      $("enc-combat").textContent = combat ? "End combat" : "Start combat";
      $("enc-combat").className = combat ? "danger-soft" : "cta";
    }
    if (combat) $("enc-combat-status").textContent = "Combat is live. Players see names, initiative, and Healthy / Bloodied / Down — never HP or AC.";
    // The last enemy fell: offer to end the fight instead of leaving a turn open.
    const won = Boolean(combat) && available && encounterLoaded && enemies.length > 0 && standing(enemies) === 0;
    $("combat-won").hidden = !won;
    if (won) $("enc-combat-status").textContent = "Every enemy is down. Tap End combat when the fight's over.";
  }
  drawTurnBar();
  drawTypedMove();
  if (!combat) { drawTurnGuide(); drawDmTurn(null, []); return; }

  const order = liveOrder();
  const me = myIndex();
  const myKey = me === null ? null : "pc:" + me;
  const current = order.find(entry => entry.key === combat.turn);
  const nextKey = upNext(order, combat.turn);
  const next = order.find(entry => entry.key === nextKey);
  $("combat-round").textContent = String(combat.round);
  $("combat-head").classList.toggle("is-my-turn", Boolean(current && current.key === myKey) && !heldNow());
  drawTurnConditions(Boolean(current && current.key === myKey));
  drawReaction();
  const held = heldNow();
  $("combat-turn").textContent = held ? "The fight waits" : !current ? (isHost ? "Ready when you are" : "Roll initiative")
    : current.key === myKey ? "Your turn!" : current.name + (current.kind === "enemy" ? " acts" : "'s turn");
  $("combat-next").textContent = !current ? (isHost ? "Tap Next turn to start round 1. Players can still add their initiative." : "The DM starts the first turn once everyone has rolled.")
    : next ? (next.key === myKey ? "You're up next — get ready." : "Up next: " + next.name) : "";
  if (held) $("combat-next").textContent = whenUp(order, combat.turn, isHost ? "" : myKey) || (current ? current.name.replace(/^The /, "") + " is up first" : "");
  $("combat-head").classList.toggle("is-held", Boolean(held));
  drawLeftOff(held, order);
  const unrolled = order.filter(entry => entry.kind === "pc" && entry.initiative === null);
  $("init-all").hidden = !isHost || Boolean(current) || !unrolled.length;
  $("init-all").textContent = "🎲 Roll initiative for " + (unrolled.length === 1 ? unrolled[0].name.replace(/^The /, "") : "the " + unrolled.length + " who haven't");
  const meOut = playsHere() && me !== null && isSittingOut(combat, me);
  if (meOut && !current) $("combat-turn").textContent = "You're sitting out";
  const foes = order.filter(entry => entry.kind === "enemy");
  const up = foes.filter(entry => entry.status !== "down").length;
  $("combat-foes").textContent = foes.length ? up + " of " + foes.length + " enemies standing" : "No enemies yet";
  $("combat-dm").hidden = !isHost;
  // The DM can stop a fight at any point (a surrender, a story turn), not
  // only once every enemy is down.
  $("combat-stop").hidden = !isHost || !available;
  drawPause();
  const myTurn = Boolean(current && current.key === myKey);
  $("combat-ask").hidden = !myTurn || !state?.ai || ended || Boolean(held);
  // While it's on hold, a stray tap mustn't pass the turn and set it off.
  $("combat-end-turn").hidden = !myTurn || onHold() || !backend.postAction || !Array.isArray(state?.actions);
  $("turn-more").hidden = $("combat-end-turn").hidden;
  if ($("turn-more").hidden) $("ready-form").hidden = true;
  drawReadied(combat, me, myTurn);
  if (!myTurn) { $("combat-end-turn").disabled = false; $("combat-end-turn").textContent = "End my turn ▶"; }

  const mine = me === null ? undefined : combat.party?.[me];
  $("combat-init").hidden = isHost || Number.isFinite(mine) || meOut; // rolled: it's in the order below
  $("init-title").textContent = Number.isFinite(mine) ? "Your initiative: " + mine : "Your initiative";
  $("init-roll").textContent = "Roll " + initiativeExpression() + (initiativeMode() === "advantage" ? " (advantage)" : "");
  $("combat-hint").hidden = isHost;
  drawTurnGuide();
  drawDmTurn(current, order);

  const local = isHost && encounterLoaded ? Object.fromEntries(enemies.map(enemy => ["en:" + enemy.id, enemy])) : {};
  $("combat-order").replaceChildren(...order.map(entry => {
    const item = document.createElement("li");
    item.className = "combatant is-" + entry.kind + (entry.status === "down" ? " is-down" : "")
      + (entry.key === combat.turn ? " is-turn" : "") + (entry.key === myKey ? " is-me" : "");
    const score = document.createElement("b");
    score.className = "init";
    score.textContent = entry.initiative ?? "–";
    const body = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = entry.name + (entry.key === myKey ? " (you)" : "");
    const meta = document.createElement("div");
    meta.className = "chips";
    const tag = document.createElement("span");
    if (entry.kind === "enemy") {
      tag.className = "state is-" + entry.status;
      tag.textContent = STATUS_TEXT[entry.status] ?? "Healthy";
      meta.append(tag);
      const own = local[entry.key];
      if (own) {
        const hp = document.createElement("span");
        hp.textContent = "HP " + own.hp + "/" + own.maxHp + " · AC " + own.ac;
        meta.append(hp);
      }
      for (const condition of entry.conditions) {
        const chip = document.createElement("span");
        chip.className = "cond";
        chip.textContent = (conditionByName[condition]?.icon ?? "") + " " + condition;
        meta.append(chip);
      }
    } else {
      const record = state.hp?.[entry.name];
      const health = partyHpStatus(record);
      tag.className = "state is-party" + (record ? " is-" + health : "");
      tag.textContent = record ? (health === "down" ? "Down" : "HP " + record.hp + "/" + record.max + (record.temp ? " +" + record.temp : "")) : "Party";
      meta.append(tag);
      const armor = combatStats(sheets[entry.name], record).find(stat => stat.label === "AC");
      if (armor) {
        const chip = document.createElement("span");
        chip.textContent = "AC " + armor.value + (armor.unconfirmed ? "?" : "");
        meta.append(chip);
      }
      if (entry.initiative === null) {
        const waiting = document.createElement("span");
        waiting.textContent = "hasn't rolled";
        meta.append(waiting);
      }
    }
    body.append(name, meta);
    item.append(score, body);
    if (entry.key === combat.turn) {
      const now = document.createElement("em");
      now.textContent = "NOW";
      item.append(now);
    }
    if (isHost && entry.kind === "pc") {
      const input = document.createElement("input");
      input.type = "number";
      input.inputMode = "numeric";
      input.className = "init-input";
      input.placeholder = "Init";
      input.value = entry.initiative ?? "";
      input.setAttribute("aria-label", "Initiative for " + entry.name);
      input.onchange = () => setInitiative(entry.character, input.value, $("combat-status"));
      const out = document.createElement("button");
      out.type = "button";
      out.className = "quiet sit-out";
      out.textContent = "Sit out";
      out.title = "Not in this fight (elsewhere in the story): no turn and no initiative prompt";
      out.setAttribute("aria-label", "Sit " + entry.name + " out of this fight");
      out.onclick = () => setSittingOut(entry.character, true, out);
      item.append(input, out);
    }
    return item;
  }), ...sittingOut(combat, state.party).map(index => {
    // Not in this fight: listed after the order, with no turn.
    const item = document.createElement("li");
    item.className = "combatant is-pc is-out" + (index === me ? " is-me" : "");
    const score = document.createElement("b");
    score.className = "init";
    score.textContent = "–";
    const body = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = partyName(index) + (index === me && playsHere() ? " (you)" : "");
    const meta = document.createElement("div");
    meta.className = "chips";
    const tag = document.createElement("span");
    tag.textContent = "sitting out this fight";
    meta.append(tag);
    body.append(name, meta);
    item.append(score, body);
    if (isHost) {
      const back = document.createElement("button");
      back.type = "button";
      back.className = "ghost sit-out";
      back.textContent = "Join fight";
      back.setAttribute("aria-label", "Bring " + partyName(index) + " into this fight");
      back.onclick = () => setSittingOut(index, false, back);
      item.append(back);
    }
    return item;
  }));
}

// The DM sits a character out of the fight (or brings them back). If it was
// their turn, the turn moves on first, so the fight isn't left on nobody.
async function setSittingOut(character, out, button) {
  if (!backend.combatSitOut || !state?.combat) return;
  button.disabled = true;
  try {
    const step = out && state.combat.turn === "pc:" + character
      ? nextTurn(liveOrder(), state.combat.turn, state.combat.round, 1) : null;
    await backend.combatSitOut(room, character, out);
    const party = { ...state.combat.party };
    if (out) party[character] = "out"; else delete party[character];
    state.combat = { ...state.combat, party };
    if (step) await publishCombat(step);
    $("combat-status").textContent = partyName(character) + (out ? " sits out this fight." : " joins the fight: they can roll initiative now.");
    drawCombat();
    sync();
  } catch (error) {
    button.disabled = false;
    $("combat-status").textContent = /could not find the function/i.test(error.message)
      ? "Sitting out needs the latest database update (migration 0018)." : error.message;
  }
}

// ── Who's at the table: each player's phone checks in every 20 seconds with
// the character it's playing (migration 0015, or the local server), and the
// DM's Party HP card lists who's here before anyone posts. ──
const here = { at: 0, character: null, off: false };
function sayHere() {
  if (isHost || boardMode || ended || here.off || !backend.here || !state?.party) return;
  if (firstSteps.active && !firstSteps.picked) return; // a new player hasn't picked yet: claim no seat
  const me = Number($("character").value);
  if (!state.party[me] || (here.character === me && Date.now() - here.at < 20000)) return;
  Object.assign(here, { at: Date.now(), character: me });
  backend.here(room, me).catch(error => { if (/could not find the function/i.test(error.message)) here.off = true; });
}
// The table keeps one presence row per account, so a phone that plays two
// characters only reports the one picked last. The DM's phone remembers each
// character it has seen for a few minutes, so the list doesn't flicker as
// that phone switches between them.
const hereSeen = new Map(); // character index → when it was last seen (ms)
const HERE_MEMORY = 5 * 60 * 1000;
function hereSet() {
  const now = Date.now();
  for (const entry of Array.isArray(state?.here) ? state.here : []) hereSeen.set(entry.character, Math.max(hereSeen.get(entry.character) ?? 0, now - (Number(entry.seconds) || 0) * 1000));
  return new Set([...hereSeen].filter(([, at]) => now - at < HERE_MEMORY).map(([character]) => character));
}
function drawHere() {
  if (isHost && state?.combat && heldNow()) drawLeftOff(heldNow(), liveOrder()); // the pause card's "Phones here"
  const line = $("here-line");
  line.hidden = !isHost || !Array.isArray(state?.here);
  if (line.hidden) return;
  const present = hereSet();
  const names = index => partyName(index).replace(/^The /, "");
  const inRoom = state.party.map((_, index) => index).filter(index => present.has(index));
  const away = state.party.map((_, index) => index).filter(index => !present.has(index));
  const strong = document.createElement("strong");
  strong.textContent = inRoom.length ? "At the table: " + inRoom.map(names).join(", ") : "No players' phones here yet.";
  line.replaceChildren(strong, away.length && inRoom.length ? " · not here yet: " + away.map(names).join(", ") : "");
}

// ── Party hit points (shared; anyone at the table can change them) ──
const HP_LABEL = { ok: "", bloodied: "Bloodied", down: "Down — death saves", unknown: "" };
const hpAvailable = () => Boolean(backend.setHp) && Boolean(state) && !state.hpUnavailable && !ended;
const partyName = index => state?.party[index]?.name;
const hpRecord = index => state?.hp?.[partyName(index)];
function sheetMaxHp(index) {
  const line = (sheets[partyName(index)]?.combat ?? []).find(([label]) => label === "HP");
  return line ? maxHpFromSheet(line[1]) : null;
}
const enemyTargets = new Map(); // enemy id → party index the DM picked
// Legendary actions used, per boss: { round, count }, kept on the host's phone
// so a reload mid-round doesn't hand them out again.
// { low, high, unconfirmed, text } or null: an unconfirmed sheet AC is a
// range shown as "18–20?" until the DM sets the real number.
const partyAc = index => acRange(sheets[partyName(index)], hpRecord(index));
// Shield cast in this fight (on the DM's phone): +5 AC against attacks until
// the start of the caster's next turn.
const SHIELD_KEY = () => "dnd-shield:" + room;
// Kept with the table too (the server's autopilot reads it), with the
// character's reaction spent for the same span.
function recordShield(index) {
  if (!state?.combat) return;
  const mark = { round: state.combat.round, turn: state.combat.turn, fight: fightTag(state.combat) };
  storage.set(SHIELD_KEY(), JSON.stringify({ ...readJson(SHIELD_KEY(), {}), [index]: mark }));
  usedSave(shared => ({ ...shared, shields: { ...shared.shields, [index]: mark }, reacted: { ...shared.reacted, [index]: mark } }));
}
// A reaction used (Uncanny Dodge, Shield): spent until their next turn starts.
function markReacted(index) {
  if (!state?.combat) return;
  const mark = { round: state.combat.round, turn: state.combat.turn, fight: fightTag(state.combat) };
  usedSave(shared => ({ ...shared, reacted: { ...shared.reacted, [index]: mark } }));
}
// Up from the turn it was used until the start of that character's next turn.
function markUp(mark, index) {
  const combat = state?.combat;
  if (!mark || typeof mark !== "object" || !combat || mark.fight !== fightTag(combat)) return false;
  return shieldUp(mark, combatOrder(combat, state.party ?? []), combat.turn, combat.round, "pc:" + index);
}
const shielded = index => markUp(readJson(SHIELD_KEY(), {})[index], index) || markUp(usedNow()?.shields?.[index], index);
const reactionSpentHere = index => markUp(usedNow()?.reacted?.[index], index);
// The AC an enemy's attack meets: Shield's +5 while it's up.
function attackAc(index, from = null) {
  const ac = partyAc(index);
  const guarded = !ac || !shielded(index) ? ac
    : { ...ac, low: ac.low + 5, high: ac.high + 5, text: (ac.low === ac.high ? String(ac.low + 5) : (ac.low + 5) + "–" + (ac.high + 5)) + " with Shield" + (ac.unconfirmed ? "?" : "") };
  // An enemy's attack on the battle map: walls between them give cover.
  return from && state?.combat && !mapMissing ? withCover(guarded, coverOn({ tokens: mapTokens, terrain: mapTerrain }, "en:" + from.id, "pc:" + partyName(index))) : guarded;
}
// Is an enemy within 5 ft of a character? The battle map when both are on
// it, otherwise the enemy's zone (Melee).
function enemyInMelee(enemy, index) {
  const here = mapTokens["en:" + enemy.id];
  const there = mapTokens["pc:" + partyName(index)];
  return here && there ? mapFeet(here, there) <= 5 : zoneOf(enemy) === "Melee";
}
function hpText(record) {
  return record ? record.hp + " / " + record.max + (record.temp ? " (+" + record.temp + " temp)" : "") : "Not set";
}
// Concentrating and hurt, from any source (the DM's Apply, an enemy card, your
// own Damage): show the Constitution save DC here and tell the table, so the
// DM sees it too.
// Every character this phone plays (a shared phone plays several): a hit on
// any of them while they're concentrating leaves a save waiting for them,
// shown with a Roll button whenever that character is picked, until it's
// rolled. (Checking only the picked character lost the save on a shared
// phone in a playtest.)
const concentratingHere = index => Boolean(readJson("dnd-conditions:" + room + ":" + index, {}).Concentrating);
const pendingKey = () => "dnd-conc-pending:" + room;
const pendingSaves = () => readJson(pendingKey(), []);
function concentrationCheck(index, damage, key = "") {
  if (!playsHere() || damage <= 0 || !concentratingHere(index)) return "";
  if ((hpRecord(index)?.hp ?? 1) <= 0) return ""; // knocked out: concentration simply ends
  // Each hit once: a story line is processed once by its id.
  if (key && concentrationSeen.keys.has(key)) return "";
  if (key) concentrationSeen.keys.add(key);
  if (key && pendingSaves().some(save => save.key === key)) return "";
  const dc = concentrationDc(damage);
  // Its own id, so passing one save clears only that one (damage typed on
  // this phone has no story line to name it).
  const id = key || "local:" + Date.now().toString(36) + ":" + Math.random().toString(36).slice(2, 8);
  storage.set(pendingKey(), JSON.stringify([...pendingSaves(), { index, damage, dc, key, id }].slice(-20)));
  const text = "🧠 " + partyName(index).replace(/^The /, "") + ": Concentration save, DC " + dc + " Constitution, or the spell ends.";
  $("notice").textContent = text;
  alertMe("roll", "Concentration save, DC " + dc, index);
  tellTable(index, "🧠 took " + damage + " damage while concentrating: DC " + dc + " Constitution save");
  drawConcentration();
  return text;
}
// The waiting saves for the picked character, with one Roll button.
function drawConcentration() {
  const me = Number($("character").value);
  const mine = !playsHere() ? [] : pendingSaves().filter(save => save.index === me);
  for (const box of document.querySelectorAll(".conc-save")) {
    box.hidden = !mine.length;
    if (!mine.length) { box.replaceChildren(); continue; }
    const save = mine[0];
    const title = document.createElement("p");
    title.className = "conc-title";
    title.textContent = "🧠 " + partyName(me).replace(/^The /, "") + " took " + save.damage + " damage while concentrating";
    const what = document.createElement("p");
    what.className = "fineprint";
    what.textContent = "Constitution save, DC " + save.dc + ": make it or the spell ends." + (mine.length > 1 ? " (" + mine.length + " hits: one save each.)" : "");
    const con = abilityMods(sheets[partyName(me)]).find(entry => entry.ability === "CON")?.save ?? 0;
    const roll = document.createElement("button");
    roll.type = "button";
    roll.className = "cta";
    roll.textContent = "Roll Con save (" + (con >= 0 ? "+" : "") + con + ")";
    roll.onclick = () => openDice("d20" + (con >= 0 ? "+" : "") + con, "Concentration save", total => {
      dice.onResult = null;
      const held = total >= save.dc;
      // Held: just this save is done. Failed: the spell ends, so all of
      // this character's waiting saves go (other characters' stay).
      const left = pendingSaves().filter(entry => held ? (entry.id ?? entry.key) !== (save.id ?? save.key) : entry.index !== me);
      storage.set(pendingKey(), JSON.stringify(left));
      $("dice-status").textContent = held ? "✓ " + total + " vs DC " + save.dc + ": you keep concentrating." : "✗ " + total + " vs DC " + save.dc + ": the spell ends.";
      tellTable(me, held ? "🧠 keeps concentrating (Con save " + total + " vs DC " + save.dc + ")" : "🧠 loses concentration (Con save " + total + " vs DC " + save.dc + ")");
      if (!held) setCondition("Concentrating", 0);
      drawConcentration();
      setTimeout(closeDice, 1500);
    });
    box.replaceChildren(title, what, roll);
  }
}
const concentrationSeen = { keys: new Set(), lastAction: null };
// Knocked to 0 HP: concentration ends (5e), wherever the damage came from.
function concentrationEndsAtZero() {
  if (!playsHere() || !state?.party?.length) return;
  const me = Number($("character").value);
  const record = hpRecord(me);
  if (!record || record.hp > 0 || !activeConditions().Concentrating) return;
  $("notice").textContent = "🧠 Down at 0 HP: your concentration ends.";
  storage.set(pendingKey(), JSON.stringify(pendingSaves().filter(save => save.index !== me)));
  setCondition("Concentrating", 0);
  drawConcentration();
}
// Damage from another phone. Where the story is shared (hosted), the phone
// that entered it posts "🩸 takes 12 damage" for that character, so each hit
// gets its own save (two hits between polls are two saves, and healing in
// between can't hide one). Without a shared story (local server), fall back
// to the drop in HP between two polls.
// A condition line for a character ("is Prone ⤵️", "is no longer Prone",
// "has Exhaustion level 2"), whoever posted it (the player, or the DM ruling
// on an enemy's hit), sets it on every phone that plays that character.
let conditionsSeen = null;
function conditionsFromStory(fresh) {
  if (!Array.isArray(fresh.actions)) return;
  const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
  if (conditionsSeen === null) { conditionsSeen = newest; return; } // not the history
  for (const action of [...fresh.actions].sort((a, b) => Number(a.id) - Number(b.id))) {
    if (Number(action.id) <= conditionsSeen) continue;
    const index = (fresh.party ?? []).findIndex(character => character.name === action.name);
    const text = String(action.text);
    const off = text.match(/^is no longer (\w+)/u);
    const on = text.match(/^is (\w+)\b/u);
    const tired = text.match(/^has Exhaustion level (\d)/u);
    // Any case: clearing exhaustion posts "is no longer exhausted".
    const said = String(tired ? "Exhaustion" : off ? off[1] : on?.[1] ?? "").toLowerCase().replace(/^exhausted$/, "exhaustion");
    const name = Object.keys(conditionByName).find(condition => condition.toLowerCase() === said);
    if (index < 0 || !name || (on && name === "Concentrating" && !off)) continue;
    const key = "dnd-conditions:" + room + ":" + index;
    const saved = readJson(key, {});
    if (off) delete saved[name]; else saved[name] = tired ? Number(tired[1]) : 1;
    storage.set(key, JSON.stringify(saved));
  }
  conditionsSeen = Math.max(conditionsSeen, newest);
  drawConditions();
}
function checkRemoteDamage(previous, fresh) {
  const me = Number($("character").value);
  const name = partyName(me);
  if (Array.isArray(fresh.actions)) {
    const newest = Math.max(0, ...fresh.actions.map(action => Number(action.id) || 0));
    if (concentrationSeen.lastAction === null) { concentrationSeen.lastAction = newest; return; } // not the history
    for (const action of fresh.actions) {
      const hurt = Number(action.id) > concentrationSeen.lastAction && String(action.text).match(/^🩸 takes (\d+) damage/u);
      const index = hurt ? (state.party ?? []).findIndex(character => character.name === action.name) : -1;
      if (hurt && index >= 0) concentrationCheck(index, Number(hurt[1]), "action:" + action.id);
    }
    concentrationSeen.lastAction = Math.max(concentrationSeen.lastAction, newest);
    return;
  }
  const before = previous.hp?.[name];
  const after = fresh.hp?.[name];
  if (before && after) concentrationCheck(me, (before.hp + (before.temp ?? 0)) - (after.hp + (after.temp ?? 0)));
}
// sameHit: more damage from a hit already applied (an attack's poison rider):
// not a fresh hit, so no extra death-save failure or concentration save.
// Undo the last HP change made on this phone (a mis-tap, the wrong
// character): it puts back the exact HP and death saves from before.
let hpUndo = null;
// Undo only while the character's HP is still what this change left (another
// phone's hit or heal since then withdraws it, rather than wipe that out).
const sameHp = (a, b) => Boolean(a && b) && a.hp === b.hp && (a.max ?? null) === (b.max ?? null) && (a.temp ?? 0) === (b.temp ?? 0);
function dropHpUndo() {
  clearTimeout(hpUndo?.timer);
  hpUndo = null;
  $("undo-toast").hidden = true;
}
function checkHpUndo() {
  if (hpUndo && !sameHp(hpRecord(hpUndo.index), hpUndo.after)) dropHpUndo();
}
function offerHpUndo(snapshot, change) {
  clearTimeout(hpUndo?.timer);
  hpUndo = { ...snapshot, after: { ...hpRecord(snapshot.index) }, timer: setTimeout(dropHpUndo, 15000) };
  $("undo-text").textContent = (change < 0 ? "−" + -change + " HP" : "+" + change + " HP") + " · " + partyName(snapshot.index).replace(/^The /, "");
  $("undo-toast").hidden = false;
}
$("undo-hp").onclick = async () => {
  if (!hpUndo) return;
  const { index, record, death, after } = hpUndo;
  dropHpUndo();
  if (!sameHp(hpRecord(index), after)) {
    $("notice").textContent = partyName(index).replace(/^The /, "") + "'s HP changed again since, so it wasn't undone.";
    return;
  }
  state.hp = { ...state.hp, [partyName(index)]: record };
  writeDeath(index, death);
  drawCombat();
  try {
    await backend.setHp(room, index, record);
    $("notice").textContent = partyName(index).replace(/^The /, "") + " is back to " + record.hp + " HP.";
  } catch (error) {
    $("notice").textContent = error.message;
  }
  sync();
};
// One hit's damage so far (its weapon damage and its rider), against the HP
// it found, so the two parts count together for massive damage.
const hitTotals = new Map();
async function adjustHp(index, change, status, { sameHit = false, crit = false, hit = null } = {}) {
  const record = hpRecord(index);
  if (!record) { status.textContent = "Set max HP first."; return; }
  const snapshot = { index, record: { ...record }, death: { ...readDeath(index) } };
  state.hp = { ...state.hp, [partyName(index)]: changePartyHp(record, change) };
  const whole = hit && change < 0 ? hitTotals.get(hit) ?? { before: { ...record }, total: 0 } : null;
  if (whole) { whole.total += -change; hitTotals.set(hit, whole); }
  // 5e at 0 HP: damage left over after dropping to 0 that equals or beats max
  // HP kills outright; hurt while already down is a death-save failure (two
  // for a critical hit), whoever entered the damage (the DM's Apply too).
  // Stable and hurt again: death saves start over.
  const atZero = change < 0 ? damageAtZero(record, -change, crit) : { dead: false, failures: 0 };
  // Massive damage from the whole hit: the rider on top of the weapon damage.
  if (whole && sameHit && damageAtZero(whole.before, whole.total).dead && readDeath(index).failures < 3) atZero.dead = true;
  const others = !(playsHere() && index === Number($("character").value));
  if (atZero.dead && (!sameHit || whole)) {
    writeDeath(index, { successes: 0, failures: 3, last: "Massive damage: " + -change + " damage, at least their max HP (" + record.max + ") past 0. Dead." });
    tellTable(index, "💀 takes " + -change + " damage: massive damage, killed outright (the DM can rule otherwise)");
  } else if (atZero.failures && !sameHit) {
    const saves = readDeath(index);
    if (saves.failures < 3) {
      const stable = saves.successes >= 3;
      const failures = Math.min(3, saves.failures + atZero.failures);
      writeDeath(index, { successes: stable ? 0 : saves.successes, failures,
        last: "Took " + -change + " damage while down: " + (atZero.failures === 2 ? "two failures (a critical hit)" : "one failure") + (stable ? " (no longer stable)" : "") });
      if (others) tellTable(index, "💀 took " + -change + " damage while down" + (atZero.failures === 2 ? " from a critical hit: two death save failures" : ": a death save failure") + " (" + failures + " ✗)");
    }
  }
  if (change > 0 && record.hp <= 0) clearDeath(index); // any healing brings them back
  drawCombat();
  const own = playsHere() && index === Number($("character").value);
  const reminder = change < 0 && own && !sameHit ? concentrationCheck(index, -change) : "";
  // Someone else's HP: a story line, so their phone can ask for a concentration
  // save for this hit (and the table hears about it).
  // (Already down: the death-save line above says it; concentration is over.)
  if (change < 0 && !own && record.hp > 0) tellTable(index, sameHit ? "🩸 takes " + -change + " more damage from the same hit" : "🩸 takes " + -change + " damage");
  try {
    await backend.adjustHp(room, index, change);
    if (reminder) status.textContent = reminder;
    offerHpUndo(snapshot, change);
  } catch (error) {
    status.textContent = error.message;
  }
  await sync();
  concentrationEndsAtZero();
  if (reminder) {
    for (const id of ["hp-sheet", "hp-combat"]) {
      const note = $(id).querySelector(".hp-status");
      if (note) note.textContent = reminder;
    }
  }
}
async function saveHp(index, values, status) {
  const max = Math.round(Number(values.max));
  if (!(max >= 1 && max <= 999)) { status.textContent = "Max HP must be 1 to 999."; return; }
  const ac = values.ac === undefined || values.ac === "" || values.ac === null ? undefined : Math.round(Number(values.ac));
  if (ac !== undefined && !(ac >= 1 && ac <= 40)) { status.textContent = "AC must be 1 to 40."; return; }
  const current = values.hp === undefined || values.hp === null || values.hp === "" ? max : Number(values.hp);
  if (!Number.isFinite(current)) { status.textContent = "Current HP must be a number."; return; }
  const record = { max, hp: Math.max(0, Math.min(max, Math.round(current))), temp: Math.max(0, Math.round(Number(values.temp) || 0)) };
  const keptAc = ac ?? hpRecord(index)?.ac;
  if (keptAc) record.ac = keptAc;
  state.hp = { ...state.hp, [partyName(index)]: record };
  if (record.hp > 0) clearDeath(index); // back above 0 (Set HP, Full heal, Everyone to full)
  drawCombat();
  try {
    await backend.setHp(room, index, record);
  } catch (error) {
    status.textContent = error.message;
  }
  sync();
}
function hpWidget(index, { compact = false, open = false } = {}) {
  const record = hpRecord(index);
  const health = partyHpStatus(record);
  const box = document.createElement("div");
  box.className = "hp-widget is-" + health + (compact ? " is-compact" : "");
  const head = document.createElement("div");
  head.className = "hp-head";
  const title = document.createElement(compact ? "strong" : "p");
  title.className = compact ? "hp-name" : "eyebrow red";
  title.textContent = compact ? partyName(index) : "HIT POINTS · " + partyName(index).toUpperCase();
  const numbers = document.createElement("p");
  numbers.className = "hp-numbers";
  numbers.textContent = hpText(record);
  head.append(title, numbers);
  box.append(head);
  if (!compact) {
    const mods = abilityMods(sheets[partyName(index)]);
    if (mods.length) {
      const grid = document.createElement("div");
      grid.className = "ability-roll-grid";
      grid.setAttribute("aria-label", "Ability checks and saving throws");
      const signed = value => (value >= 0 ? "+" : "−") + Math.abs(value);
      const expr = value => "d20" + (value >= 0 ? "+" : "-") + Math.abs(value);
      for (const entry of mods) {
        const cell = document.createElement("div");
        cell.className = "ability-roll";
        const name = document.createElement("span");
        name.textContent = entry.ability;
        const check = document.createElement("button");
        check.type = "button";
        check.className = "ability-check";
        check.textContent = signed(entry.mod);
        check.setAttribute("aria-label", "Roll a " + entry.ability + " check (" + signed(entry.mod) + ")");
        check.onclick = () => openDice(expr(entry.mod), entry.ability + " check");
        const save = document.createElement("button");
        save.type = "button";
        save.className = "ability-save" + (entry.proficient ? " is-proficient" : "");
        save.textContent = "save " + signed(entry.save);
        save.setAttribute("aria-label", "Roll a " + entry.ability + " saving throw (" + signed(entry.save) + ")");
        save.onclick = () => openDice(expr(entry.save), entry.ability + " save");
        cell.append(name, check, save);
        grid.append(cell);
      }
      box.append(grid);
    }
  }
  const stats = combatStats(sheets[partyName(index)], record);
  if (stats.length) {
    const strip = document.createElement(compact ? "p" : "div");
    strip.className = compact ? "stat-line" : "stat-grid combat-stats";
    if (compact) strip.textContent = stats.map(stat => stat.label.replace("Passive Perc.", "PP") + " " + stat.value + (stat.unconfirmed ? "?" : "")).join(" · ")
      + (sheets[partyName(index)]?.resources?.length ? "\n" + resourceSummary(index) : "");
    else {
      strip.replaceChildren(...stats.map(stat => {
        const tile = document.createElement("div");
        tile.className = "stat" + (stat.unconfirmed ? " is-unconfirmed" : "");
        const number = document.createElement("strong");
        number.textContent = stat.value;
        const label = document.createElement("span");
        label.textContent = stat.label;
        tile.append(number, label);
        return tile;
      }));
    }
    box.append(strip);
  }
  if (record) {
    const bar = document.createElement("div");
    bar.className = "hp-bar";
    const fill = document.createElement("i");
    fill.style.width = Math.round(record.hp / record.max * 100) + "%";
    bar.append(fill);
    box.append(bar);
    if (HP_LABEL[health]) {
      const note = document.createElement("p");
      note.className = "hp-state";
      const saves = health === "down" ? readDeath(index) : null;
      note.textContent = HP_LABEL[health] + (saves && (saves.successes || saves.failures)
        ? " · " + (saves.failures >= 3 ? "☠️ dead" : saves.successes >= 3 ? "stable" : saves.successes + " ✓ " + saves.failures + " ✗") : "");
      box.append(note);
    }
    if (health === "down" && !compact && playsHere() && index === Number($("character").value)) box.append(deathSaveBox(index));
  }
  const status = document.createElement("p");
  status.className = "fineprint hp-status";
  if (record) {
    const row = document.createElement("form");
    row.className = "hp-adjust";
    const amount = document.createElement("input");
    amount.type = "number";
    amount.min = "1";
    amount.inputMode = "numeric";
    amount.placeholder = "Amount";
    amount.setAttribute("aria-label", "HP amount for " + partyName(index));
    const damage = document.createElement("button");
    damage.type = "submit";
    damage.className = "danger-soft";
    damage.textContent = "Damage";
    const heal = document.createElement("button");
    heal.type = "button";
    heal.className = "ghost";
    heal.textContent = "Heal";
    const go = sign => {
      const value = Math.abs(Math.round(Number(amount.value)));
      if (!value) { amount.focus(); return; }
      amount.value = "";
      adjustHp(index, sign * value, status);
    };
    row.onsubmit = event => { event.preventDefault(); go(-1); };
    heal.onclick = () => go(1);
    row.append(amount, damage, heal);
    if (!compact && playsHere() && readRes(index).raging) {
      const halfDamage = document.createElement("button");
      halfDamage.type = "button";
      halfDamage.className = "danger-soft rage-half";
      halfDamage.textContent = "½ (rage)";
      halfDamage.title = "Raging: half damage from bludgeoning, piercing, or slashing";
      halfDamage.onclick = () => {
        const value = Math.abs(Math.round(Number(amount.value)));
        if (!value) { amount.focus(); return; }
        amount.value = "";
        adjustHp(index, -Math.floor(value / 2), status);
      };
      row.classList.add("has-rage");
      row.append(halfDamage);
    }
    box.append(row, status);
  } else {
    const max = sheetMaxHp(index);
    const hint = document.createElement("p");
    hint.className = "fineprint";
    hint.textContent = max ? "The sheet says max " + max + ". Start full, or set the current HP below." : "Enter max and current HP below.";
    box.append(hint);
    if (max) {
      const full = document.createElement("button");
      full.type = "button";
      full.className = "cta";
      full.textContent = "Start at full (" + max + ")";
      full.onclick = () => saveHp(index, { hp: max, max, temp: 0 }, status);
      box.append(full);
    }
  }
  const more = document.createElement("details");
  more.className = "fold";
  more.open = open || (!record && !sheetMaxHp(index));
  const summary = document.createElement("summary");
  summary.textContent = record ? "Set HP, max, temp, or AC" : "Set HP and AC";
  const form = document.createElement("form");
  form.className = "hp-set";
  const field = (label, value) => {
    const wrap = document.createElement("label");
    wrap.textContent = label;
    const input = document.createElement("input");
    input.type = "number";
    input.inputMode = "numeric";
    input.min = "0";
    input.max = "999";
    input.value = value ?? "";
    wrap.append(input);
    return [wrap, input];
  };
  const fallbackMax = record?.max ?? sheetMaxHp(index) ?? "";
  const [hpLabel, hpInput] = field("Current", record?.hp ?? fallbackMax);
  const [maxLabel, maxInput] = field("Max", fallbackMax);
  const [tempLabel, tempInput] = field("Temp", record?.temp ?? 0);
  // An unconfirmed sheet AC ("20 or 16?") stays blank, so saving HP never
  // confirms it by accident; the DM types the real number to confirm it.
  const sheetAc = combatStats(sheets[partyName(index)]).find(stat => stat.label === "AC");
  const [acLabel, acInput] = field("AC", record?.ac ?? (sheetAc && !sheetAc.unconfirmed ? sheetAc.value : ""));
  if (!record?.ac && sheetAc?.unconfirmed) acInput.placeholder = sheetAc.value + "?";
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "ghost";
  save.textContent = "Save";
  const rest = document.createElement("button");
  rest.type = "button";
  rest.className = "quiet";
  rest.textContent = "Full heal (long rest)";
  rest.hidden = !record;
  rest.onclick = () => saveHp(index, { hp: record.max, max: record.max, temp: 0, ac: record.ac }, status);
  form.onsubmit = event => {
    event.preventDefault();
    saveHp(index, { hp: hpInput.value, max: maxInput.value, temp: tempInput.value, ac: acInput.value }, status);
  };
  const fields = document.createElement("div");
  fields.className = "hp-fields";
  fields.append(hpLabel, maxLabel, tempLabel, acLabel);
  form.append(fields, save, rest);
  more.append(summary, form);
  box.append(more);
  if (!status.isConnected && !record) box.append(status);
  return box;
}
// ── Death saves, kept on the player's phone; each roll is posted so the DM
// sees it. Cleared when the character is back above 0 HP. ──
// The counts live in the character's shared resources record (as two "used"
// entries), so the DM and any phone see the same death saves; "last" (the
// latest roll, in words) stays on the phone that rolled it.
const deathKey = index => "dnd-death:" + room + ":" + index;
const DEATH_OK = "Death successes";
const DEATH_FAIL = "Death failures";
function readDeath(index) {
  const used = readRes(index).used ?? {};
  const local = readJson(deathKey(index), {});
  return { successes: Number(used[DEATH_OK]) || 0, failures: Number(used[DEATH_FAIL]) || 0, last: local.last ?? "", round: local.round ?? null };
}
// The round of the last death save rolled in a fight, so a second roll on
// the same turn doesn't count. Outside a fight there's no limit.
const deathRolledThisRound = index => Boolean(state?.combat?.round) && readDeath(index).round === state.combat.round;
// A fight started or ended: a save from the last fight doesn't lock this one
// (the counts stay; only the round is forgotten).
function forgetDeathRounds() {
  (state?.party ?? []).forEach((_, index) => {
    const local = readJson(deathKey(index), null);
    if (local?.round != null) storage.set(deathKey(index), JSON.stringify({ ...local, round: null }));
  });
}
function writeDeath(index, { successes, failures, last, round }) {
  const res = readRes(index);
  const used = { ...(res.used ?? {}) };
  if (successes) used[DEATH_OK] = successes; else delete used[DEATH_OK];
  if (failures) used[DEATH_FAIL] = failures; else delete used[DEATH_FAIL];
  saveRes(index, { ...res, used });
  if (last !== undefined) storage.set(deathKey(index), JSON.stringify({ last, round: round === undefined ? readJson(deathKey(index), {}).round ?? null : round }));
}
function clearDeath(index) {
  const used = readRes(index).used ?? {};
  if (used[DEATH_OK] || used[DEATH_FAIL]) writeDeath(index, { successes: 0, failures: 0, last: "" });
  else if (storage.get(deathKey(index))) storage.remove(deathKey(index));
}
function deathSaveBox(index) {
  const saves = readDeath(index);
  const box = document.createElement("div");
  box.className = "death-saves";
  const row = (label, key, mark) => {
    const line = document.createElement("div");
    line.className = "death-row is-" + key;
    const name = document.createElement("span");
    name.textContent = label;
    line.append(name);
    for (let n = 1; n <= 3; n++) {
      const pip = document.createElement("button");
      pip.type = "button";
      pip.className = "pip" + (saves[key] >= n ? " is-on" : "");
      pip.textContent = saves[key] >= n ? mark : "";
      pip.setAttribute("aria-label", label + " " + n);
      pip.onclick = () => {
        writeDeath(index, { ...readDeath(index), [key]: saves[key] >= n ? n - 1 : n, last: "" });
        drawHp();
      };
      line.append(pip);
    }
    return line;
  };
  const outcome = saves.failures >= 3 ? "dead" : saves.successes >= 3 ? "stable" : null;
  const title = document.createElement("p");
  title.className = "death-title";
  title.textContent = outcome === "dead" ? "☠️ Dead — talk to the DM" : outcome === "stable" ? "Stable — unconscious at 0 HP" : "Death saves";
  const rollButton = document.createElement("button");
  rollButton.type = "button";
  rollButton.className = "cta";
  const rolled = !outcome && deathRolledThisRound(index);
  rollButton.textContent = rolled ? "Rolled this round: next save on your next turn" : "Roll death save";
  rollButton.disabled = rolled;
  rollButton.hidden = Boolean(outcome);
  rollButton.onclick = () => openDice("d20", "Death save", async (total, landed) => {
    const natural = blessedDeathSave(total, landed.natural);
    // The tray stays open: once there's an outcome (or they're back up),
    // further rolls don't count.
    const before = readDeath(index);
    if (before.successes >= 3 || before.failures >= 3 || (hpRecord(index)?.hp ?? 0) > 0) {
      dice.onResult = null;
      $("dice-status").textContent = "No death save needed now.";
      return;
    }
    if (deathRolledThisRound(index)) {
      dice.onResult = null;
      $("dice-status").textContent = "Already rolled this round: one death save per turn.";
      return;
    }
    const result = deathSave(before, natural);
    const { outcome: what, ...counts } = result;
    const summary = what === "revived" ? "natural 20 — back up with 1 HP!"
      : what === "dead" ? "fails — dead" : what === "stable" ? "succeeds — stable"
      : (natural >= 10 ? "success" : natural === 1 ? "natural 1, two failures" : "failure") + " (" + counts.successes + " ✓ / " + counts.failures + " ✗)";
    const round = state?.combat?.round ?? null;
    writeDeath(index, what === "revived" ? { successes: 0, failures: 0, last: "Rolled 20: back up with 1 HP!", round } : { ...counts, last: "Rolled " + natural + ": " + summary, round });
    // One death save per turn: say it's recorded, then close the tray.
    $("dice-status").textContent = "✓ Recorded. Death save " + natural + ": " + summary;
    dice.onResult = null;
    setTimeout(closeDice, 1800);
    if (what === "revived") await adjustHp(index, 1, $("dice-status"));
    if (backend.postAction && Array.isArray(state?.actions)) {
      backend.postAction(room, index, "💀 death save " + natural + ": " + summary).then(sync).catch(() => {});
    }
    drawHp();
  });
  const hint = document.createElement("p");
  hint.className = "fineprint";
  hint.textContent = "Roll once at the start of each of your turns. Damage while down is a failure (counted for you when it's entered here; a critical hit is two, tap a box). Any healing brings you back.";
  const last = document.createElement("p");
  last.className = "death-last";
  last.textContent = saves.last ? "Recorded · " + saves.last : "";
  last.hidden = !saves.last;
  box.append(title, row("Successes", "successes", "✓"), row("Failures", "failures", "✗"), last, rollButton, hint);
  return box;
}

// ── Resources: spell slots and per-rest features (Rage, Channel Divinity,
// superiority dice…), kept on this phone for each character. Campaign tables
// share one record (so it carries between sessions); a practice table has its
// own. Rage and rests are posted to the story so the DM sees them. ──
const ORDINAL = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th", 7: "7th", 8: "8th", 9: "9th" };
const resKey = index => "dnd-res:" + (isPractice() ? room : "campaign") + ":" + partyName(index);
// Shared through the room (migration 0007 / the local server) when
// available, with this phone's copy as the fallback.
const resShared = () => Boolean(backend.setResources) && state?.resources !== undefined && state?.resources !== null;
function readRes(index) {
  const shared = resShared() ? state.resources[partyName(index)] : undefined;
  return shared ?? readJson(resKey(index), null) ?? { used: {}, raging: false };
}
function saveRes(index, value) {
  storage.set(resKey(index), JSON.stringify(value));
  if (!resShared()) return;
  state.resources = { ...state.resources, [partyName(index)]: value };
  backend.setResources(room, index, value).catch(error => { $("notice").textContent = "Couldn't save resources: " + error.message; });
}
// A rage lasts a minute: it ends with the fight. The DM's End combat clears it
// for everyone when resources are shared; otherwise each phone clears its own.
function endRages() {
  (state?.party ?? []).forEach((character, index) => {
    if (readRes(index).raging) saveRes(index, { ...readRes(index), raging: false });
  });
  drawHp();
}
// A rage that ended after a Frenzy swing owes a level of exhaustion. The
// flag and the exhaustion both live on the barbarian's own phone (like
// conditions), so it settles there however the rage ended: End rage, the
// DM's End combat, or a rest.
const FRENZY_KEY = index => "dnd-frenzy:" + room + ":" + index;
function settleFrenzy(index) {
  if (!playsHere() || !storage.get(FRENZY_KEY(index)) || readRes(index).raging) return;
  storage.remove(FRENZY_KEY(index));
  setCondition("Exhaustion", (activeConditions().Exhaustion ?? 0) + 1);
  $("condition-status").textContent = "Frenzy's price: one level of exhaustion (a long rest removes one).";
}
function writeRes(index, value) {
  saveRes(index, value);
  showOptions();
}
// What this character can't use right now (out of slots or uses), so the
// suggestions and Ask Claude leave it out.
function spentFor(index) {
  const character = state?.party?.[index];
  const sheet = sheets[character?.name];
  return character && sheet ? spentAbilities(character, sheet, readRes(index)) : [];
}
// What Claude should know about the table right now: the fight (round, whose
// turn, the order, enemies only as Healthy/Bloodied/Down), this character's
// HP, AC, conditions, and what's left, and the party's HP.
function tableContext(index) {
  if (!state) return "";
  const name = partyName(index);
  const short = text => String(text).replace(/^The /, "");
  const lines = [];
  const combat = state.combat;
  if (combat) {
    const order = liveOrder();
    const current = order.find(entry => entry.key === combat.turn);
    lines.push("In combat, round " + combat.round + ". " + (!current ? "Initiative is still being rolled."
      : current.key === "pc:" + index ? "It is " + name + "'s turn right now." : "It is " + current.name + "'s turn (not " + short(name) + "'s)."));
    lines.push("Initiative order: " + order.map(entry => short(entry.name) + (entry.initiative !== null ? " " + entry.initiative : "")
      + (entry.kind === "enemy" ? " [enemy, " + (STATUS_TEXT[entry.status] ?? "Healthy") + (entry.conditions.length ? ", " + entry.conditions.join(", ") : "") + "]" : "")).join("; ") + ".");
  } else {
    lines.push("Not in combat right now.");
  }
  const record = hpRecord(index);
  const ac = partyAc(index);
  const res = readRes(index);
  const me = [
    record ? "HP " + record.hp + "/" + record.max + (record.temp ? " (+" + record.temp + " temp)" : "") + (record.hp <= 0 ? ", down and making death saves" : "") : "HP not tracked",
    ac ? "AC " + ac.text : "",
    res.raging ? "raging" : ""
  ].filter(Boolean);
  if (Number($("character").value) === index && playsHere()) {
    const conditionsNow = Object.entries(activeConditions()).map(([condition, level]) => condition + (condition === "Exhaustion" ? " " + level : ""));
    if (conditionsNow.length) me.push("conditions: " + conditionsNow.join(", "));
  }
  lines.push(short(name) + ": " + me.join("; ") + ".");
  const sheet = sheets[name];
  const left = (sheet?.resources ?? []).map(resource => resource.slots
    ? "spell slots left by level (1st up): " + Object.keys(resource.slots).map(level => resourceLeft(sheet, res, slotKey(level)) + "/" + resource.slots[level]).join(", ")
    : resource.name + " " + resourceLeft(sheet, res, resource.name) + "/" + resource.max);
  if (left.length) lines.push("Left until a rest: " + left.join("; ") + ".");
  const others = state.party.map((member, other) => ({ member, other })).filter(({ other }) => other !== index)
    .map(({ member }) => {
      const hp = state.hp?.[member.name];
      return short(member.name) + (hp ? " " + (hp.hp <= 0 ? "DOWN" : hp.hp + "/" + hp.max) : "");
    });
  lines.push("Party HP: " + others.join(", ") + ".");
  return lines.join("\n").slice(0, 2000);
}

function resourceSummary(index) {
  const sheet = sheets[partyName(index)];
  const res = readRes(index);
  return (sheet?.resources ?? []).map(resource => resource.slots
    ? "Slots " + Object.keys(resource.slots).map(level => resourceLeft(sheet, res, slotKey(level))).join("·")
    : resource.name + " " + resourceLeft(sheet, res, resource.name) + "/" + resource.max + (resource.rage && res.raging ? " 😤" : "")).join(" · ");
}
function tellTable(index, text) {
  if (backend.postAction && Array.isArray(state?.actions) && !ended) backend.postAction(room, index, text).then(sync).catch(() => {});
}
function pips(total, left, onSet, label) {
  const row = document.createElement("div");
  row.className = "pips";
  for (let n = 0; n < total; n++) {
    const pip = document.createElement("button");
    pip.type = "button";
    pip.className = "pip" + (n < left ? " is-on" : "");
    pip.setAttribute("aria-label", label + ": " + (n < left ? "available — tap to use" : "used — tap to get back"));
    pip.onclick = () => onSet(n < left ? left - 1 : left + 1);
    row.append(pip);
  }
  return row;
}
function resourcesWidget(index) {
  const sheet = sheets[partyName(index)] ?? { resources: [] };
  const res = readRes(index);
  const box = document.createElement("div");
  box.className = "res-widget";
  const head = document.createElement("div");
  head.className = "res-head";
  const title = document.createElement("p");
  title.className = "eyebrow red";
  title.textContent = (sheet.resources?.length ? "RESOURCES · " : "RESTS · ") + partyName(index).toUpperCase();
  head.append(title);
  box.append(head);
  // Read the record at tap time: a widget kept across redraws must not write
  // back an older copy (death saves live in the same record).
  const set = (key, left) => {
    const max = resourceLeft(sheet, { used: {} }, key);
    const now = readRes(index);
    writeRes(index, { ...now, used: { ...now.used, [key]: Math.max(0, Math.min(max, max - left)) } });
  };
  for (const resource of sheet.resources ?? []) {
    const block = document.createElement("div");
    block.className = "res-block";
    const name = document.createElement("strong");
    name.textContent = resource.name;
    const per = document.createElement("span");
    per.className = "res-per";
    per.textContent = resource.per === "short" ? "back on a short or long rest" : resource.per === "never" ? "not refilled by rests; tap a dot when you get more" : "back on a long rest";
    const top = document.createElement("div");
    top.className = "res-top";
    top.append(name, per);
    block.append(top);
    if (resource.slots) {
      for (const [level, max] of Object.entries(resource.slots)) {
        const key = slotKey(level);
        const left = resourceLeft(sheet, res, key);
        const row = document.createElement("div");
        row.className = "slot-row";
        const label = document.createElement("span");
        label.textContent = ORDINAL[level];
        const count = document.createElement("span");
        count.className = "slot-count";
        count.textContent = left + "/" + max;
        row.append(label, pips(max, left, value => set(key, value), ORDINAL[level] + "-level slot"), count);
        block.append(row);
      }
      const how = document.createElement("details");
      how.className = "fold how-slots";
      const summary = document.createElement("summary");
      summary.textContent = "How spell slots work";
      const list = document.createElement("ul");
      for (const text of [
        "Cantrips (like Sacred Flame) are free: cast them as often as you like.",
        "Every other spell uses one slot of its level or higher. Fireball is 3rd level, so it needs a 3rd-, 4th-, or 5th-level slot.",
        "A higher slot makes some spells stronger (Fireball and Guiding Bolt: +1d6 for each level above their own).",
        "Casting from the Attack card spends the slot for you. Tap a dot to mark one used, or tap again to get it back.",
        "All slots come back after a long rest."
      ]) {
        const item = document.createElement("li");
        item.textContent = text;
        list.append(item);
      }
      how.append(summary, list);
      block.append(how);
    } else {
      const left = resourceLeft(sheet, res, resource.name);
      const row = document.createElement("div");
      row.className = "slot-row";
      const count = document.createElement("span");
      count.className = "slot-count";
      count.textContent = left + "/" + resource.max;
      if (resource.pool) {
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.max = String(resource.max);
        input.step = "1";
        input.value = String(left);
        input.setAttribute("aria-label", resource.name + " points remaining");
        input.onchange = () => {
          const value = input.valueAsNumber;
          const remaining = Number.isFinite(value) ? Math.max(0, Math.min(resource.max, Math.round(value))) : left;
          input.value = String(remaining);
          count.textContent = remaining + "/" + resource.max;
          if (Number.isFinite(value)) set(resource.name, remaining);
        };
        row.append(input, count);
      } else {
        row.append(pips(resource.max, left, value => set(resource.name, value), resource.name), count);
      }
      block.append(row);
      if (resource.rage) {
        const rage = document.createElement("div");
        rage.className = "rage-box" + (res.raging ? " is-raging" : "");
        if (res.raging) {
          const text = document.createElement("p");
          text.textContent = "😤 RAGING: advantage on Strength checks and saves, +3 melee damage, half damage from bludgeoning, piercing, and slashing. Lasts 1 minute; ends early if you're knocked out or go a turn without attacking or taking damage.";
          const end = document.createElement("button");
          end.type = "button";
          end.className = "ghost";
          end.textContent = "End rage";
          end.onclick = () => {
            writeRes(index, { ...readRes(index), raging: false });
            tellTable(index, "😤 ends the rage");
          };
          rage.append(text, end);
        } else {
          const start = document.createElement("button");
          start.type = "button";
          start.className = "cta";
          start.disabled = left < 1;
          start.textContent = left < 1 ? "No rages left — long rest" : "Start rage (bonus action)";
          start.onclick = () => {
            const next = { ...spendResource(sheet, readRes(index), resource.name), raging: true };
            writeRes(index, next);
            markTurnUse(index, "Rage", "bonus");
            tellTable(index, "😤 starts raging (" + resourceLeft(sheet, next, resource.name) + " of " + resource.max + " rages left)");
            startEffect(index, "Rage", false);
          };
          rage.append(start);
        }
        block.append(rage);
      }
    }
    if (resource.note) {
      const note = document.createElement("p");
      note.className = "fineprint";
      note.textContent = resource.note;
      block.append(note);
    }
    box.append(block);
  }
  box.append(healingBlock(index, sheet, res));
  const rests = document.createElement("div");
  rests.className = "action-row rest-row";
  const shortRest = document.createElement("button");
  shortRest.type = "button";
  shortRest.className = "ghost";
  shortRest.textContent = "Short rest";
  shortRest.onclick = () => {
    // A short rest is an hour: mid-fight it's almost always a mistap.
    if (state?.combat && !confirmTap(shortRest, "In a fight! Tap again to rest anyway")) return;
    writeRes(index, restResources(sheet, readRes(index), "short"));
    tellTable(index, "🏕️ takes a short rest");
    if (hitDice(sheet) && hpRecord(index) && hpRecord(index).hp < hpRecord(index).max) {
      $("notice").textContent = "Short rest: spend Hit Dice under Healing to get HP back.";
    }
  };
  const longRest = document.createElement("button");
  longRest.type = "button";
  longRest.className = "ghost";
  longRest.textContent = "Long rest";
  longRest.onclick = () => {
    if (!confirmTap(longRest, "Tap again: refill everything and full HP")) return;
    writeRes(index, restResources(sheet, readRes(index), "long"));
    const record = hpRecord(index);
    if (record) saveHp(index, { hp: record.max, max: record.max, temp: 0, ac: record.ac }, document.createElement("p"));
    tellTable(index, "🛌 takes a long rest");
  };
  rests.append(shortRest, longRest);
  box.append(rests);
  return box;
}
// Healing in one place: the sheet's healing spells and features (Healing
// Word, Second Wind), a Potion of Healing for anyone, and Hit Dice on a short
// rest. Each rolls the dice, spends what it uses, and heals the target.
const POTION = { name: "Potion of Healing", heal: "2d4+2", note: "An action to drink or give to someone next to you. The DM tracks how many you have." };
// A heal reads as a button, not a heading: tinted, outlined, with "Roll ▸".
function healButton(button, label, ready) {
  button.className = "heal-btn";
  const text = document.createElement("span");
  text.textContent = label;
  const go = document.createElement("span");
  go.className = "heal-go";
  go.textContent = "Roll ▸";
  button.replaceChildren(text, ...(ready ? [go] : []));
}
function healingBlock(index, sheet, res) {
  const block = document.createElement("div");
  block.className = "res-block heal-block";
  const title = document.createElement("strong");
  title.textContent = "Healing";
  block.append(title);
  const status = document.createElement("p");
  status.className = "fineprint heal-status";
  // key: what it spends (a slot, Second Wind, a Hit Die), checked again now:
  // the card may have been drawn before it ran out.
  const heal = (target, total, what, key) => {
    dice.onResult = null; // one heal per roll, even if Roll is tapped again before the tray closes
    if (!hpRecord(target)) { status.textContent = "Set " + partyName(target) + "'s max HP first, then heal."; return; }
    if (key && resourceLeft(sheet, readRes(index), key) < 1) { status.textContent = "None left: " + what + " needs a rest first."; drawHp(); return; }
    if (key) saveRes(index, spendResource(sheet, readRes(index), key));
    adjustHp(target, total, status);
    status.textContent = "💚 " + partyName(target).replace(/^The /, "") + " regains " + total + " HP (" + what + ").";
    const healText = "💚 " + (target === index ? "regains " : "heals " + partyName(target) + " for ") + total + " HP (" + what + ")";
    tellTable(index, target === index ? healText : withFeatRound(healText, state));
    drawHp();
  };
  // A sheet that tracks its potions spends one per drink.
  const potion = (sheet.resources ?? []).some(resource => resource.name === "Healing potions") ? { ...POTION, spends: "Healing potions" } : POTION;
  for (const entry of [...(sheet.heals ?? []), potion]) {
    const row = document.createElement("div");
    row.className = "heal-row";
    const levels = entry.slot ? castableLevels({ slot: entry.slot }, sheet, res) : [];
    const level = levels[0];
    const extra = entry.upcast && level > entry.slot ? level - entry.slot : 0;
    const dice = extra ? entry.heal.replace(/^(\d+)d(\d+)/, (_, count, sides) => (Number(count) + extra) + "d" + sides) : entry.heal;
    const blocked = entry.slot && !levels.length ? "No spell slots left" : entry.spends && resourceLeft(sheet, res, entry.spends) < 1 ? "None left until a rest" : "";
    const target = document.createElement("select");
    target.setAttribute("aria-label", "Who " + entry.name + " heals");
    target.append(...(state?.party ?? []).map((character, other) => new Option(other === index ? "Yourself" : character.name, String(other))).filter((_, other) => !entry.self || other === index));
    // Mass Cure Wounds: one roll and one slot for everyone in the area.
    if (entry.multi) target.prepend(new Option("Everyone (up to " + entry.multi + ")", "all"));
    target.value = entry.multi ? "all" : String(index);
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = Boolean(blocked);
    healButton(button, blocked ? entry.name + ": " + blocked : "💚 " + entry.name + " · " + dice + (level ? " (" + ORDINAL[level] + "-level slot)" : ""), !blocked);
    button.onclick = () => {
      const who = target.value === "all"
        ? (state?.party ?? []).map((_, other) => other).filter(other => !isSittingOut(state?.combat, other)).slice(0, entry.multi)
        : [Number(target.value)];
      openDice(dice, entry.name, total => {
        // Healing Word and Second Wind take the bonus action; a potion, the action.
        markTurnUse(index, entry.name, /bonus action/i.test(entry.note ?? "") ? "bonus" : /\baction\b/i.test(entry.note ?? "") ? "action" : "", Boolean(entry.slot));
        // The cost is paid once, however many it heals.
        const key = entry.slot ? slotKey(level) : entry.spends ?? null;
        if (who.length > 1 && key) {
          if (resourceLeft(sheet, readRes(index), key) < 1) { status.textContent = "None left: " + entry.name + " needs a rest first."; drawHp(); return; }
          saveRes(index, spendResource(sheet, readRes(index), key));
        }
        for (const other of who) heal(other, total, entry.name, who.length > 1 ? null : key);
        setTimeout(closeDice, 1200);
      });
    };
    const note = document.createElement("p");
    note.className = "fineprint";
    note.textContent = entry.note ?? "";
    row.append(button, ...(entry.self ? [] : [target]), note);
    block.append(row);
  }
  const dice = hitDice(sheet);
  if (dice) {
    const left = resourceLeft(sheet, res, HIT_DICE);
    const row = document.createElement("div");
    row.className = "heal-row";
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = left < 1;
    healButton(button, left < 1 ? "No Hit Dice left (half come back on a long rest)" : "💚 Spend a Hit Die · " + dice.roll + " (" + left + "/" + dice.max + " left)", left >= 1);
    button.onclick = () => openDice(dice.roll, "Hit Die", total => {
      heal(index, Math.max(0, total), "a Hit Die", HIT_DICE);
      setTimeout(closeDice, 1200);
    });
    const note = document.createElement("p");
    note.className = "fineprint";
    note.textContent = "On a short rest, spend as many Hit Dice as you like, one at a time. A long rest gives back half of them.";
    row.append(button, note);
    block.append(row);
  }
  block.append(status);
  return block;
}
function fillResources(container, index) {
  const open = container.querySelector(".how-slots")?.open ?? false;
  // Keep who each heal is aimed at across redraws.
  const targets = [...container.querySelectorAll(".heal-row select")].map(select => select.value);
  const widget = resourcesWidget(index);
  widget.querySelectorAll(".heal-row select").forEach((select, at) => { if (targets[at] !== undefined && [...select.options].some(option => option.value === targets[at])) select.value = targets[at]; });
  if (!renderInto(container, [widget])) return;
  const how = container.querySelector(".how-slots");
  if (how) how.open = open;
}

// Redraws a widget unless someone is typing in it (the poll would wipe it).
function fillHp(container, index, options = {}) {
  if (container.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) {
    // Catch up once they're done typing, so the card doesn't keep old numbers.
    container.pendingFill = [index, options];
    if (!container.dataset.waits) {
      container.dataset.waits = "1";
      container.addEventListener("focusout", () => setTimeout(() => {
        const pending = container.pendingFill;
        if (!pending || container.contains(document.activeElement)) return;
        container.pendingFill = null;
        fillHp(container, ...pending);
      }));
    }
    return;
  }
  container.pendingFill = null;
  // Keep the "Set HP" fold open across polls, but close it once HP is set.
  const known = String(Boolean(hpRecord(index)));
  const open = container.dataset.known === known && (container.querySelector("details")?.open ?? false);
  container.dataset.known = known;
  renderInto(container, [hpWidget(index, { ...options, open })]);
}
function drawHp() {
  const available = hpAvailable();
  const me = Number($("character").value);
  if (state?.party?.[me]) settleFrenzy(me);
  const ready = available && state?.party?.[me];
  drawHeroBar();
  $("hp-badge").hidden = !ready || isHost || !$("hero-bar").hidden; // the hero bar has it
  if (!ready) for (const id of ["res-sheet", "res-combat", "res-combat-fold", "rage-badge"]) $(id).hidden = true;
  $("hp-sheet").hidden = !ready;
  $("hp-combat").hidden = !ready || !state?.combat || isHost;
  $("party-hp").hidden = !isHost || !state || ended || !backend.setHp;
  $("costs").hidden = !isHost || !state || !backend.costs;
  if (isHost && state?.hpUnavailable && backend.setHp) {
    const note = document.createElement("p");
    note.className = "fineprint";
    note.textContent = "Party HP needs a one-time database update: run supabase/migrations/0006_dnd_party_hp.sql in the Supabase SQL editor.";
    $("party-hp-list").replaceChildren(note);
  }
  if (!available) return;
  if (ready) {
    const record = hpRecord(me);
    if (record?.hp > 0) clearDeath(me);
    if (resShared() && !state.resources[partyName(me)]) {
      const local = readJson(resKey(me), null);
      if (local && (Object.keys(local.used ?? {}).length || local.raging)) saveRes(me, local);
    }
    const health = partyHpStatus(record);
    $("hp-badge").className = "badge hp-badge is-" + health;
    $("hp-badge").textContent = "❤️ " + (record ? (health === "down" ? "DOWN" : record.hp + "/" + record.max + (record.temp ? " +" + record.temp : "")) : "Set HP");
    fillHp($("hp-sheet"), me);
    if (!$("hp-combat").hidden) fillHp($("hp-combat"), me);
    const hasResources = playsHere(); // rests for everyone, plus any limited features on the sheet
    $("res-sheet").hidden = !hasResources;
    $("res-combat").hidden = !hasResources || $("hp-combat").hidden;
    $("res-combat-fold").hidden = $("res-combat").hidden; // folded in a fight: the Attack card comes first
    if (hasResources) {
      fillResources($("res-sheet"), me);
      if (!$("res-combat").hidden) fillResources($("res-combat"), me);
    }
    $("rage-badge").hidden = !playsHere() || !readRes(me).raging;
  }
  if (isHost) {
    const list = $("party-hp-list");
    if (list.children.length !== state.party.length || !list.firstElementChild?.dataset.index) {
      list.replaceChildren(...state.party.map((_, index) => {
        const slot = document.createElement("div");
        slot.dataset.index = String(index);
        const row = element("button", "party-row"), card = element("div", "party-card");
        row.type = "button";
        row.setAttribute("aria-expanded", "false");
        row.onclick = () => {
          card.hidden = !card.hidden;
          row.setAttribute("aria-expanded", String(!card.hidden));
        };
        card.hidden = true;
        slot.append(row, card);
        return slot;
      }));
    }
    // The whole party in a glance, a row each; a tap opens that one's card.
    [...list.children].forEach((slot, index) => {
      const record = hpRecord(index), [row, card] = slot.children;
      const bar = element("span", "party-bar"), fill = element("i");
      fill.style.width = record?.max ? Math.max(0, Math.min(100, record.hp / record.max * 100)) + "%" : "0";
      bar.append(fill);
      row.className = "party-row is-" + partyHpStatus(record);
      renderInto(row, [element("strong", "", partyName(index)), element("b", "", record && partyHpStatus(record) === "down" ? "DOWN" : hpText(record)), bar]);
      fillHp(card, index, { compact: true });
    });
  }
}
// Before the first fight: everyone with a known max HP starts full, in one tap.
$("party-full").onclick = async () => {
  const ready = (state?.party ?? []).map((_, index) => [index, hpRecord(index)?.max ?? sheetMaxHp(index)]).filter(([, max]) => max);
  const missing = (state?.party ?? []).filter((_, index) => !(hpRecord(index)?.max ?? sheetMaxHp(index))).map(character => character.name);
  if (!ready.length) { $("party-full-status").textContent = "Nobody has a max HP yet: set one on each card."; return; }
  if (!confirmTap($("party-full"), "Tap again: " + ready.length + " characters to full HP")) return;
  $("party-full").disabled = true;
  const status = $("party-full-status");
  status.textContent = "";
  for (const [index, max] of ready) await saveHp(index, { hp: max, max, temp: 0, ac: hpRecord(index)?.ac }, status);
  $("party-full").disabled = false;
  if (!status.textContent) status.textContent = "Everyone is at full HP." + (missing.length ? " Still needs a max HP: " + missing.join(", ") + "." : "");
};
// The whole party rests at once (host): a long rest refills everyone's slots
// and uses and sets full HP; a short rest brings back short-rest abilities
// and tells players to spend Hit Dice on their Sheet. One update tells the
// table; each character's resources save through the normal path.
async function partyRest(kind) {
  const button = $(kind === "long" ? "party-long-rest" : "party-short-rest");
  if (state?.combat && !confirmTap(button, "In a fight! Tap again to rest anyway")) return;
  if (!state?.combat && !confirmTap(button, kind === "long" ? "Tap again: everyone gets a long rest" : "Tap again: everyone takes a short rest")) return;
  button.disabled = true;
  const status = $("party-full-status");
  status.textContent = "";
  const rested = [];
  for (const [index, character] of (state?.party ?? []).entries()) {
    const sheet = sheets[character.name];
    if (sheet) saveRes(index, restResources(sheet, readRes(index), kind));
    const record = hpRecord(index);
    const max = record?.max ?? sheetMaxHp(index);
    if (kind === "long" && max) await saveHp(index, { hp: max, max, temp: 0, ac: record?.ac }, status);
    rested.push(character.name.replace(/^The /, ""));
  }
  showOptions();
  if (backend.postScene && rested.length) {
    await backend.postScene(room, kind === "long"
      ? "🛌 The party takes a long rest. Hit points, spell slots and abilities are restored."
      : "🏕️ The party takes a short rest (about an hour). Short-rest abilities are back; spend Hit Dice on your Sheet to heal.").then(sync).catch(() => {});
  }
  button.disabled = false;
  if (!status.textContent) status.textContent = (kind === "long" ? "Long rest for " : "Short rest for ") + (rested.join(", ") || "nobody yet") + ".";
}
$("party-short-rest").onclick = () => partyRest("short");
$("party-long-rest").onclick = () => partyRest("long");
$("hp-badge").onclick = () => {
  showTab("sheet");
  scrollToCard($("hp-sheet"));
};

// ── Hit reports: a player tells the DM "🎯 hit Bandit 2 for 14 damage"
// (a story line); the DM's phone offers to apply it to that enemy. ──
let lastDamageRoll = null;
const HANDLED_KEY = () => "dnd-hits-handled:" + room;
const handledHits = () => new Set(readJson(HANDLED_KEY(), []));
// Handled on this phone, and marked on the story line itself ("· ✓ DM
// applied"), so another DM screen at the table (a second device on the same
// account) never applies it twice.
function markHit(action, how = "applied", mark = "") {
  storage.set(HANDLED_KEY(), JSON.stringify([...handledHits(), action.id].slice(-300)));
  if (!backend.editAction || !Array.isArray(state?.actions)) return;
  const text = hitHandledText(action.text, how, mark);
  state.actions = state.actions.map(entry => entry.id === action.id ? { ...entry, text } : entry);
  backend.editAction(room, action.id, text).catch(() => {}); // this phone remembers it either way
}
function drawHitReport() {
  const combat = state?.combat;
  const form = $("hit-report");
  form.hidden = !combat || !playsHere() || ended || !backend.postAction || !Array.isArray(state?.actions);
  drawAttack();
  if (form.hidden) return;
  const targets = (combat.enemies ?? []).filter(enemy => enemy.status !== "down");
  const select = $("hit-target");
  if (document.activeElement !== select) {
    const chosen = select.value;
    select.replaceChildren(new Option(targets.length ? "Which enemy?" : "No enemies standing", ""),
      ...targets.map(enemy => new Option(enemy.name + " · " + (STATUS_TEXT[enemy.status] ?? ""), enemy.name)));
    select.value = targets.some(enemy => enemy.name === chosen) ? chosen : "";
  }
  $("hit-last").hidden = !lastDamageRoll;
  if (lastDamageRoll) $("hit-last").textContent = "Use last roll: " + lastDamageRoll.total + " (" + lastDamageRoll.label + ")";
}
$("hit-last").onclick = () => { if (lastDamageRoll) $("hit-amount").value = lastDamageRoll.total; };
$("hit-report").onsubmit = async event => {
  event.preventDefault();
  const enemy = $("hit-target").value;
  const amount = Math.round(Number($("hit-amount").value));
  if (!enemy) { $("hit-status").textContent = "Pick the enemy you hit."; return; }
  if (!(amount >= 1 && amount <= 999)) { $("hit-status").textContent = "Enter the damage (1–999)."; return; }
  const button = $("hit-report").querySelector("button[type=submit]");
  button.disabled = true;
  try {
    await backend.postAction(room, Number($("character").value), withFeatRound(hitReportText(enemy, amount), state));
    $("hit-status").textContent = "Sent: " + amount + " damage to " + enemy + ". The DM applies it.";
    $("hit-amount").value = "";
    sync();
  } catch (error) {
    $("hit-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};

// ── The attack flow: pick one of your attacks, roll to hit (the DM calls
// hit or miss; a natural 20 is a crit, a natural 1 misses), roll the right
// damage, send it to the DM. Save spells skip the to-hit roll. ──
// Attacks a player adds themselves (Roan has no full sheet yet), kept on this
// phone per character like resources: per campaign, or per practice table.
const signedNumber = value => (value >= 0 ? "+" : "−") + Math.abs(value);
const customKey = index => "dnd-custom-attacks:" + (isPractice() ? room : "campaign") + ":" + partyName(index);
const customAttacks = index => readJson(customKey(index), []).filter(entry =>
  entry && typeof entry.name === "string" && Number.isInteger(entry.hit) && parseDice(String(entry.damage ?? "")))
  .map(entry => ({ ...entry, custom: true }));
// Heavy Weapon's swings and damage follow the turn (liveAttack).
const attacksFor = index => [...(sheets[partyName(index)]?.attacks ?? []).map(attack => liveAttack(attack, { round: state?.combat?.round ?? 0, landed: landedThisTurn(index, attack.name) })), ...customAttacks(index)];
$("attack-custom-form").onsubmit = event => {
  event.preventDefault();
  const me = Number($("character").value);
  const name = $("custom-name").value.trim();
  const hit = Math.round(Number($("custom-hit").value));
  const damage = $("custom-damage").value.replace(/\s+/g, "").toLowerCase();
  const type = $("custom-type").value.trim();
  const status = $("custom-status");
  if (!name) { status.textContent = "Give the attack a name."; return; }
  if ($("custom-hit").value === "" || !(hit >= -5 && hit <= 20)) { status.textContent = "To hit is the bonus you add to the d20, like 7."; return; }
  if (!parseDice(damage) || !/d/.test(damage)) { status.textContent = "Damage is dice plus a bonus, like 1d8+4."; return; }
  if (attacksFor(me).some(entry => entry.name.toLowerCase() === name.toLowerCase())) { status.textContent = "There's already an attack called " + name + "."; return; }
  const saved = readJson(customKey(me), []);
  storage.set(customKey(me), JSON.stringify([...saved, { name, hit, damage, type }].slice(-12)));
  for (const id of ["custom-name", "custom-hit", "custom-damage", "custom-type"]) $(id).value = "";
  status.textContent = "Added " + name + ". Pick it above to attack.";
  attackFlow.index = attacksFor(me).length - 1;
  resetAttack();
  drawAttack();
};
const attackFlow = { character: null, index: 0, options: new Set(), step: "ready", toHit: null, crit: false, damage: null, sent: [], level: null, spent: false, spentManeuver: false, notes: [], fast: null };
// A miss goes in the story too, so the DM can tell it from a skipped turn.
// It's posted once it's final: straight away when no second d20 can change
// it, otherwise when the player moves on (next attack, another attack or
// character, End my turn).
function flushMiss() {
  if (attackFlow.step !== "miss" || attackFlow.missTold || !attackFlow.missText || attackFlow.character === null) return;
  if (!backend.postAction || !Array.isArray(state?.actions)) return;
  attackFlow.missTold = true;
  backend.postAction(room, attackFlow.character, attackFlow.missText).then(sync).catch(() => {});
}
// Done with: missed, or the damage went to the DM (or there's no one to send it to).
function attackFinished() {
  if (attackFlow.step === "miss") return true;
  if (attackFlow.step !== "damage") return false;
  return attackFlow.sent.length > 0 || !backend.postAction || !Array.isArray(state?.actions);
}
// Each character's unfinished attack, kept while this phone plays someone else.
const parkedAttacks = new Map();
// After a reload (or anything that cleared the card), pick an unanswered or
// answered-but-unrolled to-hit back up from the story: the character's latest
// attack line is "🎯 attacks X" with no hit or miss sent after it.
const RESUMED_KEY = () => "dnd-resumed-asks:" + room;
function resumeAsk(me) {
  if (attackFlow.step !== "ready" || !state?.combat || !Array.isArray(state?.actions)) return;
  const name = partyName(me);
  const mine = state.actions.filter(action => action.name === name && /^🎯 /u.test(String(action.text)));
  const line = mine.at(-1);
  const ask = line && parseAttackAsk(line.text);
  if (!ask || ask.verdict === "miss" || Date.now() - Number(line.created) > 30 * 60 * 1000) return;
  // Retired only once the player moves on (resetAttack), so a second reload
  // still finds an attack that isn't finished.
  if (readJson(RESUMED_KEY(), []).includes(line.id)) return;
  const [, attackName, castLevel] = ask.detail.match(/^with (.+?)(?: \((\d)(?:st|nd|rd|th)-level\))?, \d+ to hit/) ?? [];
  const index = attacksFor(me).findIndex(entry => entry.name === attackName);
  if (index < 0 || ask.toHit === null) return;
  attackFlow.index = index;
  // The slot was paid for at that level: the damage is rolled at it too.
  attackFlow.level = castLevel ? Number(castLevel) : attacksFor(me)[index].slot ?? null;
  attackFlow.spent = true; // the slot or use was spent when it was rolled
  attackFlow.toHit = { total: ask.toHit, natural: null, critical: false, fumble: false, mode: "normal", typed: true };
  attackFlow.ask = { text: String(line.text).replace(/ · (✓ DM: hit|✗ DM: miss)$/u, ""), after: Number(line.id) - 1, character: me };
  attackFlow.step = ask.verdict === "hit" ? "hit" : "waiting";
  attackFlow.resumeTarget = ask.enemy;
  attackFlow.rolledAt = ask.enemy;
}
function resetAttack(keepChoice = true) {
  // One-attack options (Dread Ambusher shot, a maneuver) end with the attack.
  if (attackFlow.step !== "ready" && attackFlow.character !== null) {
    for (const option of sheets[partyName(attackFlow.character)]?.attackOptions ?? []) {
      if (option.lasts === "attack") attackFlow.options.delete(option.name);
    }
    saveAttackOptions(attackFlow.character);
  }
  flushMiss(); // a miss left on the card is final once the player moves on
  // An attack the player moved on from is never picked back up from the story.
  if (attackFlow.ask && Array.isArray(state?.actions)) {
    const { text, after } = attackFlow.ask;
    const line = state.actions.find(action => Number(action.id) > after && String(action.text).startsWith(text));
    if (line) storage.set(RESUMED_KEY(), JSON.stringify([...readJson(RESUMED_KEY(), []), line.id].slice(-100)));
  }
  Object.assign(attackFlow, { step: "ready", toHit: null, crit: false, damage: null, sent: [], spent: false, spentManeuver: false, notes: [], choice: {}, second: false, missTold: false, missText: "", area: new Set(), areaSeeded: false, areaManual: false, blastTold: false, ask: null, rolledAt: null, shared: null, fast: null });
  blastAim = noBlast(); // the next cast is aimed afresh
  if (!keepChoice) Object.assign(attackFlow, { index: 0, level: null, options: new Set() });
}
// The options each character has on (Great Weapon Master, Reckless, Hunter's
// Mark), kept on this phone so switching characters or reloading keeps them.
// turn: the round it was this character's turn, so "turn" options end with it.
// cast: options already cast (Hunter's Mark), so ticking them again is free.
const attackOptionsKey = index => "dnd-attack-options:" + room + ":" + index;
function saveAttackOptions(index) {
  const saved = readJson(attackOptionsKey(index), {});
  storage.set(attackOptionsKey(index), JSON.stringify({ ...saved, names: [...attackFlow.options] }));
}
function attackOptionsState(index, sheet, combat) {
  const saved = readJson(attackOptionsKey(index), {});
  const byName = Object.fromEntries((sheet.attackOptions ?? []).map(option => [option.name, option]));
  const myTurn = combat?.turn === "pc:" + index;
  // This character's turn ended (or a new round started) since "turn" options were set.
  const turnOver = saved.turn != null && (!myTurn || saved.turn !== combat?.round);
  const concentrating = Boolean(activeConditions().Concentrating);
  const cast = (saved.cast ?? []).filter(name => byName[name] && (!byName[name].concentration || concentrating));
  const names = (saved.names ?? []).filter(name => {
    const option = byName[name];
    if (!option || option.lasts === "attack" && !attackFlow.options.has(name)) return false;
    if (option.lasts === "turn" && turnOver) return false;
    if (option.turns && !optionRunning(option, saved.started?.[name], combat)) return false;
    return !option.cast || cast.includes(name);
  });
  const next = { ...(saved.started ? { started: saved.started } : {}), ...(saved.last ? { last: saved.last } : {}), names, cast, turn: myTurn ? combat.round : turnOver ? null : saved.turn ?? null };
  if (JSON.stringify(next) !== JSON.stringify(saved)) storage.set(attackOptionsKey(index), JSON.stringify(next));
  return next;
}
// When this character's option was last used (a charged shot) or started
// (Berserk), kept with their other choices: { fight, round }.
function markOption(index, field, name) {
  const saved = readJson(attackOptionsKey(index), {});
  storage.set(attackOptionsKey(index), JSON.stringify({ ...saved, [field]: { ...saved[field], [name]: { fight: fightTag(state?.combat), round: state?.combat?.round ?? 1 } } }));
}
const isBloodied = index => { const record = hpRecord(index); return Boolean(record) && record.hp > 0 && record.hp <= record.max / 2; };
function setDiceMode(mode) {
  dice.mode = mode;
  for (const button of $("dice-mode").children) button.classList.toggle("is-active", button.dataset.mode === mode);
  drawInspireDice();
}
const stepButton = (text, className, onclick) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.onclick = onclick;
  return button;
};
const stepText = (text, className = "") => {
  const line = document.createElement("p");
  line.className = "attack-line " + className;
  line.textContent = text;
  return line;
};
// One obvious next button per step; the rest ("It missed", a second d20,
// removing your own attack) fold under "Other choices", which stays open
// across redraws until the step changes.
let moreOpen = false, moreStep = "";
function moreFold(items) {
  const buttons = items.filter(Boolean);
  if (!buttons.length) return [];
  if (moreStep !== attackFlow.step) { moreStep = attackFlow.step; moreOpen = false; }
  const fold = document.createElement("details");
  fold.className = "fold more-steps";
  fold.open = moreOpen;
  fold.ontoggle = () => { moreOpen = fold.open; };
  const summary = document.createElement("summary");
  summary.textContent = "Other choices";
  fold.append(summary, ...buttons);
  return [fold];
}
const rolledText = result => result?.natural == null ? "" : " (rolled " + result.natural + ")";
// Set while the Attack card is ready to roll to hit: sends a total the player
// typed in the story box ("25 to hit") as if rolled on the card.
let typedToHit = null;
// Spells that stay up once cast (Spiritual Weapon): which ones this phone has
// cast in the current fight, and at what level, so later attacks spend no slot.
const lastingUp = new Map();
const lastingCast = new Map(); // "<index>:<name>" → the turn it was cast
// Weapon attacks made this turn, per character, so the card can say "1 more
// attack in this Attack action" (Extra Attack is easy to forget).
// What each character has used this turn is kept on this phone too, so a
// reload mid-turn (a locked phone, switching apps while the DM calls the hit)
// doesn't forget the action is spent: the turn guide still says End my turn.
// Only the current turn's entries count (each carries its turn tag). Turn
// tags restart at round 1 in every fight, so the records are wiped when a
// fight starts or ends (forgetTurns), and an entry older than half an hour is
// dropped on load: a reload mid-turn is minutes, not a fight later.
const TURN_MEMORY_AGE = 30 * 60 * 1000;
const turnMemories = [];
function turnMemory(name) {
  const key = "dnd-turn-" + name + ":" + room;
  let saved = {};
  try { saved = JSON.parse(storage.get(key) ?? "{}") ?? {}; } catch {}
  const fresh = Object.entries(saved).filter(([, value]) => Date.now() - Number(value?.at ?? 0) < TURN_MEMORY_AGE);
  const map = new Map(fresh.map(([index, value]) => [Number(index), value]));
  const set = map.set.bind(map);
  const clear = map.clear.bind(map);
  const save = () => { try { storage.set(key, JSON.stringify(Object.fromEntries(map))); } catch {} };
  map.set = (index, value) => { set(index, { ...value, at: Date.now() }); save(); return map; };
  map.clear = () => { clear(); save(); };
  turnMemories.push(map);
  return map;
}
function forgetTurns() { for (const map of turnMemories) map.clear(); laterUsed.clear(); }
const attacksMade = turnMemory("attacks");
const turnTag = () => state?.combat ? state.combat.round + ":" + state.combat.turn : "";
// Resource features used this turn (Living Shadow…), shown as used.
const featureTaps = new Map(); // when each was last tapped: "2|Living Shadow"
const usedFeatures = turnMemory("features"); // character index → { turn, names }
const featuresThisTurn = index => { const entry = usedFeatures.get(index); return entry && entry.turn === turnTag() ? entry.names : []; };
// Action Surge this turn: each one adds a whole Attack action.
const surges = turnMemory("surges"); // character index → { turn, count }
const surgesThisTurn = index => { const entry = surges.get(index); return entry && entry.turn === turnTag() ? entry.count : 0; };
// Attacks added on top of the Attack action by a bonus action (Dum Dum's
// Extra Attack and Action Surge): they don't add an action, only swings.
const extraSwings = turnMemory("swings"); // character index → { turn, count, from }
const swingsThisTurn = index => { const entry = extraSwings.get(index); return entry && entry.turn === turnTag() ? entry.count : 0; };
const attackCap = (index, per) => per * (1 + surgesThisTurn(index)) + swingsThisTurn(index);
// Hits landed this turn with an attack whose damage steps down (Heavy Weapon).
const landedHits = turnMemory("landed"); // character index → { turn, names }
const landedThisTurn = (index, name) => { const entry = landedHits.get(index); return entry && entry.turn === turnTag() ? entry.names.filter(other => other === name).length : 0; };
// The bonus actions that buy more swings and can still be used this turn.
function moreSwings(index) {
  const sheet = sheets[partyName(index)];
  if (!turnsRunning() || usesThisTurn(index).bonus >= 1) return [];
  return [...(sheet?.extraAttack && attacksThisTurn(index) ? [sheet.extraAttack.name] : []),
    ...(sheet?.resources ?? []).filter(resource => resource.surge && resource.adds && resourceLeft(sheet, readRes(index), resource.name) >= 1 && !(resource.notBloodied && isBloodied(index))).map(resource => resource.name)];
}
function attacksThisTurn(index) {
  const entry = attacksMade.get(index);
  return entry && entry.turn === turnTag() ? entry.count : 0;
}
// Only while turns are running: before round 1 (or with no fight) there's no
// turn boundary to clear it, so it would warn forever.
const turnsRunning = () => Boolean(state?.combat?.turn);
// One action and one bonus action a turn (each Action Surge adds an action).
// An Attack action covers its Extra Attack swings; after those, the next
// swing is another Attack action. free: part of another attack (the shadow's
// copied throw) and costs nothing.
let turnEndShown = ""; // "<character>@<turn>" already taken up to the turn card
const turnUses = turnMemory("uses"); // index → { tag, spells, attackActions, bonus, last, lastBonus }
const isBonusAction = attack => /bonus action/i.test(attack.note ?? "");
function usesThisTurn(index) {
  const entry = turnUses.get(index);
  return entry && entry.tag === turnTag() ? entry : { tag: turnTag(), spells: 0, attackActions: 0, bonus: 0, last: "", lastBonus: "", actionSpell: "", bonusSpell: "" };
}
const actionsUsed = uses => uses.spells + uses.attackActions;
function markUsedOnce(index, attack) {
  if (!turnsRunning() || attack.free) return;
  const uses = { ...usesThisTurn(index) };
  if (attack.bonusStrike) {
    // A monk's bonus strike: the bonus action, unless Flurry of Blows already took it.
    Object.assign(uses, { strikes: (uses.strikes ?? 0) + 1 });
    if (uses.bonus < 1) Object.assign(uses, { bonus: 1, lastBonus: attack.name });
  } else if (attack.perAction) {
    // Called after countAttack: this swing is in attacksThisTurn already.
    const actions = Math.ceil(Math.min(attacksThisTurn(index), attack.perAction * (1 + surgesThisTurn(index)) + (swingsThisTurn(index) ? 0 : Infinity)) / attack.perAction);
    if (actions > uses.attackActions) Object.assign(uses, { attackActions: actions, last: "the Attack action" });
  } else if (isBonusAction(attack)) {
    Object.assign(uses, { bonus: uses.bonus + 1, lastBonus: attack.name, bonusSpell: uses.bonusSpell || (castsSpell(index, attack) ? attack.name : "") });
  } else {
    Object.assign(uses, { spells: uses.spells + 1, last: attack.name, actionSpell: uses.actionSpell || (castsSpell(index, attack) ? attack.name : "") });
  }
  turnUses.set(index, uses);
}
// A leveled spell cast this turn (a Spiritual Weapon already up from an
// earlier turn only attacks; casting it is what counts).
function castsSpell(index, attack) {
  if (!attack.slot) return false;
  if (!attack.lasting) return true;
  const key = index + ":" + attack.name;
  return !lastingUp.has(key) || lastingCast.get(key) === turnTag();
}
// What a feature costs on your turn, from its rule's header ("Bonus action",
// "Action"): Rage, Living Shadow, Healing Word, Hunter's Mark, Turn Undead…
function featureCost(name) {
  const meta = lookupRule(name)?.meta ?? "";
  return /\bbonus action\b/i.test(meta) ? "bonus" : /(^|·)\s*Action\b/.test(meta) ? "action" : "";
}
// Count a non-attack use of the action or bonus action on your own turn, so
// the Attack card and the turn guide know it's gone.
function markTurnUse(index, name, kind, leveled = false) {
  if (!kind || !turnsRunning() || state?.combat?.turn !== "pc:" + index) return;
  const uses = { ...usesThisTurn(index) };
  if (kind === "bonus") Object.assign(uses, { bonus: uses.bonus + 1, lastBonus: name, bonusSpell: uses.bonusSpell || (leveled ? name : "") });
  else Object.assign(uses, { spells: uses.spells + 1, last: name, actionSpell: uses.actionSpell || (leveled ? name : "") });
  turnUses.set(index, uses);
}
// Nothing left to attack with this turn: the action (and any Action Surge) is
// spent, the Attack action has no swings left, and no bonus-action attack is
// waiting. Moving on then means ending the turn.
function actionSpent(index) {
  if (!turnsRunning() || state?.combat?.turn !== "pc:" + index) return false;
  const uses = usesThisTurn(index);
  const made = attacksThisTurn(index);
  // The weapon in hand counts: Dum Dum swings a heavy weapon once, or two
  // one-handed ones twice.
  const per = (made ? attacksMade.get(index)?.per : 0) || attacksFor(index).find(attack => attack.perAction)?.perAction || 0;
  if (per && !swingsThisTurn(index) && made % per !== 0) return false; // swings left in this Attack action
  if (per && made && made < attackCap(index, per)) return false; // Action Surge swings
  return actionsUsed(uses) >= 1 + surgesThisTurn(index);
}
// Bonus-action attacks still open this turn (Spiritual Weapon, Shadow Slash),
// leaving out any the card would block: no slot left for a spell that isn't
// already up, or none of the resource it spends.
function bonusAttacksLeft(index) {
  if (usesThisTurn(index).bonus >= 1) return [];
  const sheet = sheets[partyName(index)];
  const res = readRes(index);
  return attacksFor(index).filter(attack => isBonusAction(attack)
    && (!attack.slot || (attack.lasting && lastingUp.has(index + ":" + attack.name)) || castableLevels(attack, sheet, res).length)
    && (!attack.spends || resourceLeft(sheet, res, attack.spends) >= 1)
    && (!attack.whileRaging || res.raging)
    && !(usesThisTurn(index).actionSpell && castsSpell(index, attack))).map(attack => attack.name);
}
const attacksSpent = index => actionSpent(index) && !bonusAttacksLeft(index).length && !moreSwings(index).length;
// Why this attack would be one action (or bonus action) too many, or "".
// A monk's bonus-action strike (bonusStrike names the feature that doubles
// it): one a turn from Martial Arts, two once Flurry of Blows is used, and
// none when the bonus action went to something else (Dec 6: Brother Oslo got
// six Flurry strikes in one turn, because the strike counted as free).
function bonusStrikeBlock(index, attack) {
  const uses = usesThisTurn(index);
  const flurry = featuresThisTurn(index).includes(attack.bonusStrike) || uses.lastBonus === attack.bonusStrike;
  const made = uses.strikes ?? 0;
  if (flurry && made >= 2) return attack.bonusStrike + " gives two strikes, and you've made both this turn. End your turn, or pick something else.";
  if (!flurry && made >= 1) return "Martial Arts gives one bonus strike a turn, and you've made it. " + attack.bonusStrike + " (1 ki) would have given two; end your turn, or pick something else.";
  if (!flurry && uses.bonus >= 1 && uses.lastBonus !== attack.name) return "You've already used your bonus action this turn (" + uses.lastBonus + "), so there's no bonus strike left.";
  return "";
}
function turnBlock(index, attack) {
  if (!turnsRunning() || attack.free) return "";
  if (attack.bonusStrike) return bonusStrikeBlock(index, attack);
  const uses = usesThisTurn(index);
  if (isBonusAction(attack)) {
    if (uses.bonus >= 1) return "You've already used your bonus action this turn (" + uses.lastBonus + "). Pick something else, or end your turn.";
    // A bonus-action spell and a leveled action spell can't share a turn.
    return uses.actionSpell && castsSpell(index, attack) ? "You cast " + uses.actionSpell + " with your action, so a bonus-action spell this turn can only be a cantrip." : "";
  }
  if (uses.bonusSpell && castsSpell(index, attack) && actionsUsed(uses) < 1 + surgesThisTurn(index)) {
    return "You cast " + uses.bonusSpell + " as a bonus action, so your action spell this turn can only be a cantrip.";
  }
  // Swings left in an Attack action already started: the swing count on the card handles those.
  if (attack.perAction && attacksThisTurn(index) % attack.perAction !== 0) return "";
  if (attack.perAction && swingsThisTurn(index) && attacksThisTurn(index) < attackCap(index, attack.perAction)) return "";
  if (actionsUsed(uses) < 1 + surgesThisTurn(index)) return "";
  // Only offer a bonus action when one is on the sheet and still unused.
  const bonusLeft = uses.bonus < 1 && attacksFor(index).some(isBonusAction);
  const hint = sheets[partyName(index)]?.turnHint;
  return "You've already used your action this turn (" + uses.last + "). Only one action a turn: "
    + (bonusLeft ? "pick a bonus action, or end your turn." : "end your turn.") + (hint ? " " + hint : "");
}
function countAttack(index, per) {
  attacksMade.set(index, { turn: turnTag(), count: attacksThisTurn(index) + 1, per });
}
function attackCountText(index, attack) {
  const made = attacksThisTurn(index);
  const per = attack.perAction;
  const cap = attackCap(index, per);
  const why = swingsThisTurn(index) ? extraSwings.get(index).from : "Action Surge";
  if (!made) return (attack.countNote ? attack.countNote : attack.firstTurn ? "First turn of the fight: " + per + " attacks. Damage by hit: " + attack.steps.join(", then ") + "."
    : per === 1 ? "Your Attack action is one attack." : "Your Attack action is " + per + " attacks" + (sheets[partyName(index)]?.extraAttack ? "." : " (Extra Attack).")) + (cap > per ? " " + why + ": " + cap + " this turn." : "");
  if (made < cap) return "Attack " + (made + 1) + " of " + cap + (cap > per ? " this turn (" + why + ")." : attack.countNote ? ": only at another target next to the first." : " in this Attack action.");
  const more = moreSwings(index);
  return "That's " + made + " attack" + (made === 1 ? "" : "s") + " this turn. " + (more.length ? more.join(" or ") + " (bonus action) gives more." : "Action Surge, if you have one, gives more.");
}
// ── This turn: the features a character uses on their turn (Rage, Action
// Surge, Second Wind), one tap each on the Attack card, showing what's
// active and what's left, so using one is never a hunt through the Sheet. ──
function drawTurnFeatures(me, sheet, res) {
  const box = $("turn-features");
  const items = [];
  const chip = (text, className = "is-on") => { const item = document.createElement("span"); item.className = "turn-feature " + className; item.textContent = text; return item; };
  const button = (text, onclick, disabled = false) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "turn-feature";
    item.textContent = text;
    item.disabled = disabled;
    item.onclick = onclick;
    return item;
  };
  for (const resource of sheet.resources ?? []) {
    const left = resource.max ? resourceLeft(sheet, res, resource.name) : 0;
    if (resource.rage) {
      if (res.raging) items.push(chip("😤 Raging (+damage, half from weapons)"));
      else items.push(button(left ? "😤 Start rage · bonus action (" + left + " left)" : "😤 No rages left", () => {
        const next = { ...spendResource(sheet, readRes(me), resource.name), raging: true };
        writeRes(me, next);
        markTurnUse(me, "Rage", "bonus");
        tellTable(me, "😤 starts raging (" + resourceLeft(sheet, next, resource.name) + " of " + resource.max + " rages left)");
        startEffect(me, "Rage", false);
        drawAttack();
      }, !left));
    } else if (resource.surge && resource.adds) {
      // Dum Dum's Action Surge: a bonus action for more swings, not a second action.
      if (swingsThisTurn(me) && extraSwings.get(me).from === resource.name) { items.push(chip("⚡ " + resource.name + ": +" + resource.adds + " attacks this turn")); continue; }
      const bloodied = resource.notBloodied && isBloodied(me);
      const bonusGone = turnsRunning() && usesThisTurn(me).bonus >= 1;
      items.push(button("⚡ " + resource.name + (!left ? ": none left (short rest)" : bloodied ? ": not while Bloodied" : bonusGone ? ": bonus action used" : " · bonus action, " + resource.adds + " more attacks (" + left + " left)"), () => {
        saveRes(me, spendResource(sheet, readRes(me), resource.name));
        extraSwings.set(me, { turn: turnTag(), count: swingsThisTurn(me) + resource.adds, from: resource.name });
        markTurnUse(me, resource.name, "bonus");
        tellTable(me, "⚡ uses " + resource.name + ": " + resource.adds + " more attacks this turn");
        drawHp();
        drawAttack();
      }, !left || bloodied || bonusGone));
    } else if (resource.surge) {
      const used = surgesThisTurn(me);
      if (used) items.push(chip("⚡ Action Surge: " + attackCap(me, attacksFor(me).find(attack => attack.perAction)?.perAction ?? 1) + " attacks this turn"));
      if (!used || left) items.push(button(left ? "⚡ Action Surge · another action (" + left + " left)" : "⚡ Action Surge: none left (short rest)", () => {
        saveRes(me, spendResource(sheet, readRes(me), resource.name));
        surges.set(me, { turn: turnTag(), count: surgesThisTurn(me) + 1 });
        tellTable(me, "⚡ uses Action Surge: one more action this turn");
        drawHp();
        drawAttack();
      }, !left));
    }
  }
  // Dum Dum's Extra Attack: a bonus action for the weapon's swings again, at
  // a second target.
  if (sheet.extraAttack) {
    const { name, needs } = sheet.extraAttack;
    const weapon = attacksFor(me)[attackFlow.index];
    if (swingsThisTurn(me) && extraSwings.get(me).from === name) items.push(chip("⚔️ " + name + ": +" + swingsThisTurn(me) + " this turn"));
    else if (weapon?.extraSwings) {
      const bonusGone = turnsRunning() && usesThisTurn(me).bonus >= 1;
      items.push(button("⚔️ " + name + (bonusGone ? ": bonus action used" : " · bonus action, " + weapon.extraSwings + " more with " + weapon.name + " (" + needs + ")"), () => {
        extraSwings.set(me, { turn: turnTag(), count: swingsThisTurn(me) + weapon.extraSwings, from: name });
        markTurnUse(me, name, "bonus");
        tellTable(me, "✨ uses " + name + " (" + weapon.name + ")");
        drawAttack();
      }, bonusGone));
    }
  }
  // Features a resource pays for that aren't attacks (Roan's Living Shadow and
  // Death Mark, Turn Undead, Precision Attack): one tap spends it, tells the
  // table and shows it's used this turn.
  const attackNames = new Set(attacksFor(me).map(attack => baseName(attack.name)));
  const optionNames = new Set((sheet.attackOptions ?? []).flatMap(option => [baseName(option.name), ...(option.choices ?? []).map(([name]) => baseName(name))]));
  for (const resource of sheet.resources ?? []) {
    for (const covered of resource.covers ?? []) {
      const [name, cost] = Array.isArray(covered) ? covered : [covered, 1];
      if (/^Combat Superiority$/i.test(name) || attackNames.has(baseName(name)) || optionNames.has(baseName(name))) continue;
      const own = (sheet.resources ?? []).find(entry => entry.name === name && entry.max); // Death Mark has its own use too
      const left = resourceLeft(sheet, res, resource.name);
      const ownLeft = own ? resourceLeft(sheet, res, own.name) : Infinity;
      // Usable again while there's something left (Precision Attack on each
      // swing); the count says it's already in play this turn.
      const used = featuresThisTurn(me).filter(entry => entry === name).length;
      // A second tap before the first one shows would spend it twice.
      const fresh = Date.now() - (featureTaps.get(me + "|" + name) ?? 0) < 2000;
      const can = left >= cost && ownLeft >= 1 && !fresh;
      const item = button((used ? "✓ " : "✨ ") + name + (used ? " ×" + used + " this turn" : "") + " · uses " + cost + " (" + resource.name + ": " + left + " left)", () => {
        let next = readRes(me);
        for (let n = 0; n < cost; n++) next = spendResource(sheet, next, resource.name);
        if (own) next = spendResource(sheet, next, own.name);
        saveRes(me, next);
        usedFeatures.set(me, { turn: turnTag(), names: [...featuresThisTurn(me), name] });
        featureTaps.set(me + "|" + name, Date.now());
        setTimeout(drawAttack, 2100);
        markTurnUse(me, name, featureCost(name));
        tellTable(me, "✨ uses " + name + " (" + resourceLeft(sheet, next, resource.name) + " " + resource.name + " left)");
        drawHp();
        drawAttack();
      }, !can);
      item.dataset.feature = name;
      items.push(item);
    }
  }
  // A spell that stays up (Hunter's Mark): show it's on, so it isn't cast twice.
  for (const name of readJson(attackOptionsKey(me), {}).cast ?? []) {
    const option = (sheet.attackOptions ?? []).find(entry => entry.name === name);
    if (option && (!option.concentration || activeConditions().Concentrating)) items.push(chip("🎯 " + name + " · up" + (option.concentration ? " (concentrating)" : "")));
  }
  // Heals a character uses on themselves (Second Wind).
  for (const entry of sheet.heals ?? []) {
    if (!entry.self || !entry.spends) continue;
    const left = resourceLeft(sheet, res, entry.spends);
    items.push(button(left ? "💚 " + entry.name + " · " + entry.heal + " (" + left + " left)" : "💚 " + entry.name + ": none left", () => openDice(entry.heal, entry.name, total => {
      dice.onResult = null;
      // No HP to heal yet: don't spend the use (as the Sheet's healing does).
      if (!hpRecord(me)) { $("dice-status").textContent = "Set " + partyName(me) + "'s max HP first (Sheet tab), then heal."; return; }
      if (resourceLeft(sheet, readRes(me), entry.spends) < 1) return;
      saveRes(me, spendResource(sheet, readRes(me), entry.spends));
      adjustHp(me, total, $("dice-status"));
      tellTable(me, "💚 regains " + total + " HP (" + entry.name + ")");
      $("dice-status").textContent = "💚 +" + total + " HP (" + entry.name + ").";
      drawHp();
      setTimeout(closeDice, 1200);
    }), !left));
  }
  box.hidden = !items.length || !playsHere();
  if (!items.length) { box.replaceChildren(); return; }
  const label = document.createElement("span");
  label.className = "turn-features-label";
  label.textContent = "This turn";
  box.replaceChildren(label, ...items);
}
// The DM's call on a waiting to-hit roll, read back from the story line.
function readVerdict() {
  const ask = attackFlow.ask;
  if (attackFlow.step !== "waiting" || !ask || !Array.isArray(state?.actions)) return;
  const name = partyName(ask.character);
  const line = state.actions.filter(action => Number(action.id) > ask.after && action.name === name && String(action.text).startsWith(ask.text))
    .map(action => parseAttackAsk(action.text)).find(parsed => parsed?.verdict);
  if (!line) return;
  attackFlow.step = line.verdict;
  if (line.verdict === "miss") attackFlow.missTold = true; // the DM's call already says so
  navigator.vibrate?.(line.verdict === "hit" ? [60, 40, 60] : 120);
}
const FAST_BEAT = 650; // time to read "HIT!" before the damage dice open
let fastDamage = () => {};
const laterUsed = new Set(); // once-a-turn damage already added this turn
let fastTapAt = -Infinity;
const fastButton = (text, go) => {
  // An impatient double tap is one swing: the second tap does nothing.
  const button = stepButton(text, "cta", () => {
    if (performance.now() - fastTapAt < 800) return;
    fastTapAt = performance.now();
    go();
  });
  button.dataset.fast = "1";
  return button;
};
function drawAttack() {
  typedToHit = null;
  if (attackFlow.step !== "ready") toldMove = null; // the typed attack is being rolled
  readVerdict();
  const combat = state?.combat;
  if (!combat) lastingUp.clear();
  const card = $("attack-card");
  card.hidden = !combat || !playsHere() || ended;
  if (card.hidden) { blastAim = noBlast(); return; }
  const me = Number($("character").value);
  const sheet = sheets[partyName(me)] ?? {};
  $("attack-custom").open ||= !attacksFor(me).length;
  if (attackFlow.character !== me) {
    const leaving = attackFlow.character;
    if (leaving !== null && attackFlow.step !== "ready" && !attackFinished()) {
      parkedAttacks.set(leaving, { ...attackFlow, sent: [...attackFlow.sent], area: new Set(attackFlow.area ?? []), resumeTarget: $("attack-target").value || null });
      attackFlow.ask = null; // parked, not abandoned: the reset below mustn't retire it
    } else {
      flushMiss();
    }
    attackFlow.character = null;
    resetAttack(false);
    attackFlow.character = me;
    const parked = parkedAttacks.get(me);
    if (parked) { parkedAttacks.delete(me); Object.assign(attackFlow, parked, { character: me }); }
  }
  resumeAsk(me);
  const optionState = attackOptionsState(me, sheet, combat);
  attackFlow.options = new Set(optionState.names);
  const attacks = attacksFor(me);
  const baseAttack = attacks[attackFlow.index];
  const res = readRes(me);
  const lastingKey = me + ":" + baseAttack?.name;
  // A lasting concentration spell (Spirit Guardians) is up only while the
  // caster is still Concentrating: when that ends, the next use costs a slot.
  if (baseAttack?.concentration && lastingUp.has(lastingKey) && !activeConditions().Concentrating) lastingUp.delete(lastingKey);
  const up = Boolean(baseAttack?.lasting) && lastingUp.has(lastingKey);
  const levels = castableLevels(baseAttack, sheet, res);
  if (up) attackFlow.level = lastingUp.get(lastingKey);
  else if (baseAttack?.slot && !attackFlow.spent && !levels.includes(attackFlow.level)) attackFlow.level = levels[0] ?? null;
  // A maneuver whose dice ran out doesn't carry into the next attack.
  if (attackFlow.step === "ready") {
    for (const option of sheet.attackOptions ?? []) {
      if (option.spends && resourceLeft(sheet, res, option.spends) < 1) attackFlow.options.delete(option.name);
      if (optionReadyAt(option, optionState.last?.[option.name], combat)) attackFlow.options.delete(option.name); // still charging
    }
  }
  const attack = baseAttack?.slot && attackFlow.level ? upcastAttack(baseAttack, attackFlow.level) : baseAttack;
  const isOn = option => attackFlow.options.has(option.name) || Boolean(option.rage && res.raging) || Boolean(option.hidden && activeConditions().Invisible);
  $("attack-title").textContent = "Attack · " + partyName(me).replace(/^The /, "");
  drawTurnFeatures(me, sheet, res);

  // Spell slots left, and spells with none left greyed out before they're
  // picked (the DM can still allow one, so they stay tappable).
  const slotLevels = Object.keys((sheet.resources ?? []).find(resource => resource.slots)?.slots ?? {}).map(Number).sort((a, b) => a - b);
  $("attack-slots").hidden = !slotLevels.length;
  $("attack-slots").textContent = slotLevels.length ? "Slots left: " + slotLevels.map(level => ORDINAL[level] + " " + resourceLeft(sheet, res, slotKey(level))).join(" · ") : "";
  $("attack-list").replaceChildren(...attacks.map((entry, index) => {
    const outOfSlots = Boolean(entry.slot) && !(entry.lasting && lastingUp.has(me + ":" + entry.name)) && !castableLevels(entry, sheet, res).length;
    const label = (entry.save ? entry.name + " · DC " + entry.dc + " " + entry.save : entry.auto ? entry.name + " · always hits · " + entry.damage : entry.name + " +" + entry.hit + " · " + entry.damage) + (outOfSlots ? " · no slots left" : "");
    const chip = stepButton(label, "chip" + (index === attackFlow.index ? " is-active" : "") + (outOfSlots ? " is-spent" : ""), () => {
      attackFlow.index = index;
      attackFlow.level = null;
      resetAttack();
      drawAttack();
    });
    chip.setAttribute("aria-pressed", String(index === attackFlow.index));
    return chip;
  }));
  // Melee-only options (Raging, Reckless) don't apply to a thrown or ranged attack.
  const options = attack && !attack.save && !attack.auto ? (sheet.attackOptions ?? []).filter(option => optionFits(option, attack)) : [];
  if (attack?.custom) {
    $("attack-note").replaceChildren(...["To hit: " + signedNumber(attack.hit), "Damage: " + attack.damage + (attack.type ? " " + attack.type : ""), "Your own attack (kept on this phone)."].map((text, index) => {
      const line = document.createElement(index < 2 ? "strong" : "span");
      line.textContent = text;
      return line;
    }));
  } else if (attack) {
    const math = attackBreakdown(attack, sheet, options.filter(isOn));
    const lines = [
      math.hit ? "To hit: " + math.hit : "Save: " + math.dc,
      baseAttack.slot ? ORDINAL[baseAttack.slot] + "-level spell: " + (baseAttack.lasting ? "one slot when cast; attacks after that are free" : "uses a spell slot") : baseAttack.spends ? "Uses " + baseAttack.spends + " (" + resourceLeft(sheet, res, baseAttack.spends) + " left)" : "",
      "Damage: " + math.damage + (attack.type ? " " + attack.type : ""),
      attack.note ?? ""
    ].filter(Boolean);
    $("attack-note").replaceChildren(...lines.map((text, index) => {
      const line = document.createElement(index < 1 || text.startsWith("Damage") ? "strong" : "span");
      line.textContent = text;
      return line;
    }));
  } else {
    $("attack-note").textContent = "No attacks on this sheet yet: add your own below (name, to hit, damage), or use Other damage.";
  }
  $("attack-options").replaceChildren(...options.map(option => {
    const label = document.createElement("label");
    label.className = "attack-option";
    label.dataset.option = option.name; // a Moves suggestion can find it
    label.title = option.note ?? "";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = isOn(option);
    const castUp = Boolean(option.cast) && optionState.cast.includes(option.name);
    const castLevels = option.cast && !castUp ? castableLevels({ slot: option.cast }, sheet, res) : [];
    // Still charging, whatever step the attack is at (one already picked for
    // this attack stays picked).
    const readyAt = optionReadyAt(option, optionState.last?.[option.name], combat);
    const running = optionRunning(option, optionState.started?.[option.name], combat);
    const tooHealthy = Boolean(option.needsBloodied) && !running && !isBloodied(me);
    const spentOut = !box.checked && (readyAt || tooHealthy ? true : option.spends ? resourceLeft(sheet, res, option.spends) < 1 : Boolean(option.cast) && !castUp && !castLevels.length);
    // Once the d20 is rolled, options that change it (to-hit, advantage) are
    // locked; damage-only ones (a maneuver on a hit) stay open until damage.
    const locked = attackFlow.step === "damage" || attackFlow.step === "miss"
      || (attackFlow.step !== "ready" && Boolean(option.hit || option.mode || option.auto));
    box.disabled = spentOut || locked;
    box.onchange = () => {
      if (box.checked) attackFlow.options.add(option.name); else attackFlow.options.delete(option.name);
      if (box.checked && option.turns && !running) {
        markOption(me, "started", option.name);
        tellTable(me, "✨ goes " + option.name + " (" + option.turns + " turns)");
      }
      const saved = readJson(attackOptionsKey(me), {});
      const casting = box.checked && option.cast && !castUp;
      if (casting) saved.cast = [...new Set([...(saved.cast ?? []), option.name])];
      // Store the choice before anything below redraws the card from storage.
      storage.set(attackOptionsKey(me), JSON.stringify({ ...saved, names: [...attackFlow.options] }));
      if (casting) {
        // Cast it: spend the lowest slot that's left, once; concentration starts.
        const level = castLevels[0];
        const next = spendResource(sheet, readRes(me), slotKey(level));
        attackFlow.notes = [...(attackFlow.notes ?? []), "Cast " + option.name + " with a " + ORDINAL[level] + "-level slot (" + resourceLeft(sheet, next, slotKey(level)) + " left)" + (option.concentration ? "; you're concentrating on it" : "")];
        if (option.concentration) { setCondition("Concentrating", 1); startEffect(me, option.name, true); }
        if (/bonus action/i.test(option.note ?? "")) markTurnUse(me, option.name, "bonus", true);
        saveRes(me, next);
        drawHp();
        showOptions();
      }
      drawAttack();
    };
    if (option.choices && box.checked) {
      // Which maneuver: the DM is told its name and the save it calls for.
      const pick = document.createElement("select");
      pick.setAttribute("aria-label", "Which " + option.name.replace(/ \(.*\)$/, "").toLowerCase());
      pick.append(...option.choices.map(([name]) => new Option(name, name)));
      pick.value = attackFlow.choice?.[option.name] ?? option.choices[0][0];
      pick.disabled = attackFlow.step === "damage" || attackFlow.step === "miss";
      pick.onchange = () => { attackFlow.choice = { ...attackFlow.choice, [option.name]: pick.value }; };
      pick.onclick = event => event.stopPropagation();
      pick.dataset.option = option.name;
      queueMicrotask(() => label.after(pick));
    }
    const text = document.createElement("span");
    if (option.unconfirmed) label.classList.add("is-unconfirmed");
    text.textContent = option.name + (option.unconfirmed ? " (DM OK?)" : "") + (option.rage && res.raging ? " 😤" : "")
      + (option.cast ? (castUp ? " · up" : spentOut ? " (no slots left)" : " · uses a " + ORDINAL[castLevels[0]] + "-level slot")
        : readyAt ? " (charging: ready in round " + readyAt + ")" : tooHealthy ? " (only while Bloodied)" : running ? " · until the end of round " + (optionState.started[option.name].round + option.turns - 1)
        : spentOut ? " (none left)" : option.spends ? " · " + resourceLeft(sheet, res, option.spends) + " left" : "");
    label.append(box, text);
    return label;
  }));

  const select = $("attack-target");
  if (document.activeElement !== select) {
    const chosen = attackFlow.resumeTarget ?? select.value;
    attackFlow.resumeTarget = null;
    const targets = (combat.enemies ?? []).filter(enemy => enemy.status !== "down");
    select.replaceChildren(new Option(targets.length ? "Which enemy?" : "No enemies standing", ""),
      ...targets.map(enemy => new Option(enemy.name + " · " + (STATUS_TEXT[enemy.status] ?? ""), enemy.name)));
    select.value = targets.some(enemy => enemy.name === chosen) ? chosen : "";
  }
  // Once the to-hit is with the DM, the attack stays on that enemy: the call
  // was against its AC. If it falls before the damage lands, the lock lifts.
  if (attackFlow.rolledAt && attackFlow.step !== "ready") {
    if ([...select.options].some(option => option.value === attackFlow.rolledAt)) select.value = attackFlow.rolledAt;
    else attackFlow.rolledAt = null;
  }
  select.disabled = Boolean(attackFlow.rolledAt) && attackFlow.step !== "ready";
  select.title = select.disabled ? "Rolled against " + attackFlow.rolledAt + ": the damage goes there too" : "";

  const steps = $("attack-steps");
  // A saving-throw spell (Fireball, Flame Strike) can catch several enemies:
  // tick each one in the area instead of picking a single target, and the
  // same damage roll goes to all of them (the DM rolls each one's save).
  // A volley (split) rolls once to hit and shares its damage out the same way.
  const area = Boolean(attack?.area && (attack.save || attack.split)); // area spells only: Sacred Flame still has one target
  select.closest("label").hidden = area;
  if (!attack) { syncBlast(me, null, []); steps.replaceChildren(); return; }
  // Weather and night: an enemy this character can't see is attacked at
  // disadvantage, one that can't see them at advantage.
  const aim = attack.save || area ? null : (combat.enemies ?? []).find(enemy => enemy.name === select.value);
  const edge = aim && !mapMissing ? sightEdge({ tokens: mapTokens, terrain: mapTerrain }, "pc:" + partyName(me), "en:" + aim.id) : { unseen: false, blind: false };
  const chosenOptions = [...options.filter(isOn), ...(edge.blind ? [{ name: "Can't see them", mode: "disadvantage" }] : []), ...(edge.unseen ? [{ name: "They can't see you", mode: "advantage" }] : [])];
  const built = buildAttack(attack, chosenOptions, { crit: attackFlow.crit, extraCritDice: attack.ranged ? 0 : sheet.critExtraDice ?? 0 }); // Brutal Critical is melee only
  const parts = [];
  if (!attackFlow.area) attackFlow.area = new Set();
  const standingNames = [...select.options].map(option => option.value).filter(Boolean);
  for (const name of [...attackFlow.area]) if (!standingNames.includes(name) && !attackFlow.sent.includes(name)) attackFlow.area.delete(name);
  const caught = syncBlast(me, area ? baseAttack : null, standingNames);
  // Start from the dropdown's enemy once per attack; after that an empty
  // list means the player unticked everyone.
  if (area && !attackFlow.areaSeeded) {
    attackFlow.areaSeeded = true;
    if (select.value && !attackFlow.area.size) attackFlow.area.add(select.value);
  }
  if (area) {
    const box = document.createElement("fieldset");
    box.className = "area-targets";
    const legend = document.createElement("legend");
    legend.textContent = "Who's in the area? Tick every target";
    box.append(legend);
    if (!standingNames.length) box.append(stepText("No enemies standing.", "fineprint"));
    for (const name of standingNames) {
      const label = document.createElement("label");
      const tick = document.createElement("input");
      tick.type = "checkbox";
      tick.checked = attackFlow.area.has(name);
      tick.disabled = attackFlow.sent.includes(name);
      tick.onchange = () => { attackFlow.areaManual = true; if (tick.checked) attackFlow.area.add(name); else attackFlow.area.delete(name); drawAttack(); };
      label.append(tick, " " + [...select.options].find(option => option.value === name).textContent + (attackFlow.sent.includes(name) ? " · sent" : ""));
      box.append(label);
    }
    const { blast } = blastAim;
    if (blast && !attackFlow.sent.length && Object.keys(mapTokens).length) {
      const aura = blast.self && blast.shape === "radius";
      if (blast.self && !blastAim.from) parts.push(stepText("💥 " + blastLabel(blast) + ": put your token on the map to see who it reaches.", "fineprint"));
      else if (aura) parts.push(stepText("💥 " + blastLabel(blast) + " around you: the enemies in reach are ticked.", "fineprint"));
      else parts.push(stepButton(caught ? "🎯 Aim " + blast.name + " again" : "🎯 Aim " + blast.name + " on the map (" + blastLabel(blast) + ")", caught ? "quiet" : "ghost", aimBlast));
      if (caught?.friends.length) parts.push(stepText((blast.sculpts ? "🛡️ In the blast, and spared by Sculpt Spells: " : "⚠️ The blast also catches ") + caught.friends.map(name => name.replace(/^The /, "")).join(", ") + (blast.sculpts ? "." : ". The DM will be told."), blast.sculpts ? "fineprint" : "is-miss"));
    }
    parts.push(box);
  }
  // Spend the slot (or Channel Divinity) when the spell is cast, and a
  // superiority die when its maneuver is used on a hit.
  const spend = stage => {
    let next = readRes(me);
    const notes = [];
    if (!attackFlow.spent) {
      if (baseAttack.slot && attackFlow.level && !up) {
        next = spendResource(sheet, next, slotKey(attackFlow.level));
        notes.push("Used a " + ORDINAL[attackFlow.level] + "-level slot (" + resourceLeft(sheet, next, slotKey(attackFlow.level)) + " left)");
        if (baseAttack.lasting) { lastingUp.set(lastingKey, attackFlow.level); lastingCast.set(lastingKey, turnTag()); }
        if (baseAttack.concentration) { setCondition("Concentrating", 1); startEffect(me, baseAttack.name, true); }
      }
      if (baseAttack.spends) {
        next = spendResource(sheet, next, baseAttack.spends);
        notes.push("Used " + baseAttack.spends + " (" + resourceLeft(sheet, next, baseAttack.spends) + " left)");
      }
      attackFlow.spent = true;
    }
    if (stage === "damage" && !attackFlow.spentManeuver) {
      for (const option of chosenOptions.filter(option => option.spends)) {
        next = spendResource(sheet, next, option.spends);
        notes.push("Used a " + option.spends.replace(/ dice$/, " die") + " (" + resourceLeft(sheet, next, option.spends) + " left)");
      }
      attackFlow.spentManeuver = true;
    }
    if (notes.length) {
      attackFlow.notes = [...(attackFlow.notes ?? []), ...notes];
      saveRes(me, next);
      drawHp();
      showOptions(); // Moves stops suggesting what just ran out
    }
  };
  let blocked = "";
  if (baseAttack.slot && !attackFlow.spent && !levels.length && !up) {
    blocked = "No spell slots left for " + baseAttack.name + " (it needs a " + ORDINAL[baseAttack.slot] + "-level slot or higher). Take a long rest, or fix the dots under Resources.";
  } else if (baseAttack.whileRaging && !res.raging) {
    blocked = baseAttack.name + " is only while you're raging. Start a rage first (This turn, above).";
  } else if (baseAttack.spends && !attackFlow.spent && resourceLeft(sheet, res, baseAttack.spends) < 1) {
    blocked = "No " + baseAttack.spends + " left — it comes back on a rest.";
  } else if (baseAttack.onBloodied && (combat.enemies ?? []).find(enemy => enemy.name === select.value)?.status !== "bloodied") {
    blocked = baseAttack.name + " only works on a Bloodied enemy (half HP or less). " + ((combat.enemies ?? []).some(enemy => enemy.status === "bloodied") ? "Pick one above." : "Nobody is Bloodied yet.");
  } else if (baseAttack.split && standingNames.length < baseAttack.split) {
    blocked = baseAttack.name + " needs " + baseAttack.split + " or more targets.";
  }
  // On hold, a pick stays ready and nothing rolls: a blow would set the
  // enemies off while the table is still finding its chairs.
  const waits = onHold();
  if (waits && attackFlow.step === "ready") blocked = "⏸️ The fight is paused. Pick your attack and target now: they stay ready for when it's back on.";
  const onceText = turnBlock(me, baseAttack);
  const once = Boolean(onceText);
  // The charged shot is used up whether it hits or not; it charges again.
  const chargeUsed = () => { for (const option of chosenOptions.filter(option => option.every)) markOption(me, "last", option.name); };
  const rollDamage = () => { spend("damage"); chargeUsed(); openDice(built.damage, attack.name + " damage", total => {
    dice.onResult = null; // one roll per tap: a second tap doesn't replace the damage
    if (baseAttack.steps) landedHits.set(me, { turn: turnTag(), names: [...(landedHits.get(me)?.turn === turnTag() ? landedHits.get(me).names : []), baseAttack.name] });
    attackFlow.damage = total;
    attackFlow.step = "damage";
    drawAttack();
    setTimeout(closeDice, 1200);
  }); };
  // ⚡ One tap: the attack rolls to hit, and once the DM says it hit, rolls the
  // damage and sends it. `fast` marks that attack: { rolled, sent } so each of
  // the two happens once, whatever else redraws the card. Not for a phone
  // rolling real dice, and "one roll at a time" is always there.
  const target_ = select.value;
  const canFast = !realDice() && Boolean(backend.postAction) && Array.isArray(state?.actions)
    && (area ? [...attackFlow.area].length >= (attack.split || 1) : Boolean(target_));
  fastDamage = () => { rollDamage(); rollNow({ sure: true }); };
  // Damage a player may add once it hits (Sneak Attack, a smite): offered then.
  const later = !attackFlow.fast || attackFlow.step !== "hit" ? [] : options.filter(option => laterOption(option) && !isOn(option)
    && !(option.spends && resourceLeft(sheet, res, option.spends) < 1) && !(/once per turn/i.test(option.note ?? "") && laterUsed.has(me + "@" + turnTag() + ":" + option.name)));
  const goOn = () => {
    const run = attackFlow.fast;
    if (!run || run.rolled) return;
    run.rolled = true;
    // The to-hit tray may still be closing (a natural 20 needs no call), or the
    // player has another roll open: wait for it, then go.
    const go = tries => setTimeout(() => {
      if (attackFlow.fast !== run || !["hit", "rolled"].includes(attackFlow.step)) return;
      if ($("dice-tray").hidden) fastDamage();
      else if (tries) go(tries - 1);
      else run.rolled = false; // left open: the button on the card does it
    }, FAST_BEAT);
    go(15);
  };
  const made = attacksThisTurn(me);
  // Past the Attack action's swings, another attack needs something else
  // (Action Surge, a bonus-action attack): a second tap says so.
  const cap = baseAttack.perAction ? attackCap(me, baseAttack.perAction) : 0;
  const actionDone = Boolean(baseAttack.perAction) && made >= cap;
  // Nothing left to attack with this turn (the action is spent and no
  // bonus-action attack is waiting): moving on means ending the turn, so the
  // button takes the player back up to the turn card instead of offering a
  // free swing.
  const turnDone = attacksSpent(me);
  // Action used, a bonus-action attack still open: say so instead of "Next attack".
  const bonusOnly = !turnDone && actionSpent(me) ? [...bonusAttacksLeft(me), ...moreSwings(me)] : [];
  // The card stays on this attack's result, so the turn guide up top keeps
  // pointing at End my turn.
  const again = Boolean(attackFlow.fast) && canFast && !area && !turnDone && !once && Boolean(baseAttack.perAction) && made > 0 && made < cap;
  const next = again ? stepButton("⚡ Attack " + target_ + " again (" + (cap - made) + " more this turn)", "quiet", () => {
    resetAttack(); drawAttack();
    $("attack-steps").querySelector("[data-fast]")?.click();
  }) : turnDone ? stepButton("Done attacking: end your turn ▲", "quiet", () => {
    showTab("combat");
    scrollToCard($("combat-head"), TURN_CARD_GLIDE);
  }) : bonusOnly.length ? stepButton("Bonus action left: " + bonusOnly.join(" or "), "quiet", () => {
    resetAttack(); drawAttack();
    if (moreSwings(me).includes(bonusOnly[0])) { scrollToCard($("attack-card")); return; } // one tap on the This turn strip
    const pick = attacksFor(me).findIndex(attack => attack.name === bonusOnly[0]);
    if (pick >= 0 && pick !== attackFlow.index) $("attack-list").children[pick]?.click();
  }) : stepButton(baseAttack.perAction && made && made < cap
    ? "Next attack (" + (cap - made) + " more this turn" + (cap > baseAttack.perAction ? ", " + (swingsThisTurn(me) ? extraSwings.get(me).from : "Action Surge") : "") + ")"
    : actionDone ? "Attack action done" + (made > baseAttack.perAction ? " (+" + (made - baseAttack.perAction) + " extra)" : "") : "Next attack", "quiet", event => {
      if (actionDone && !confirmTap(event.currentTarget, "Tap again: an extra attack (Action Surge or a bonus action)")) return;
      resetAttack(); drawAttack();
    });
  // Rolled with advantage or disadvantage but only one d20 went in: roll the
  // other one here so the higher (or lower) roll, crit included, is the one
  // that counts and gets sent.
  const secondRoll = () => {
    if (!attackFlow.toHit || attackFlow.toHit.typed || attackFlow.second || attackFlow.toHit.mode !== "normal" || built.save || attackFlow.ask) return [];
    const take = mode => stepButton(mode === "advantage" ? "Advantage? Roll the second d20" : "Disadvantage? Roll the second d20", "quiet", () => {
      openDice(built.toHit, attack.name + " to hit (" + mode + ")", (total, result) => {
        dice.onResult = null; // one roll per tap
        const first = attackFlow.toHit;
        const kept = keepD20(first, result, mode);
        attackFlow.second = true;
        attackFlow.toHit = kept;
        attackFlow.crit = kept.critical;
        attackFlow.step = kept.critical ? "hit" : kept.fumble ? "miss" : "rolled";
        attackFlow.notes = [...(attackFlow.notes ?? []), "Rolled " + first.natural + " and " + result.natural + " with " + mode + ": " + kept.natural + " counts."];
        drawAttack();
        setTimeout(closeDice, 1200);
      });
    });
    return [take("advantage"), take("disadvantage")];
  };
  const tellMiss = () => {
    const target = area ? [...attackFlow.area].join(", ") : $("attack-target").value;
    const rolled = attackFlow.toHit ? " (" + (attackFlow.toHit.fumble ? "natural 1" : attackFlow.toHit.total + " to hit") + ")" : "";
    attackFlow.missText = "🎯 missed " + (target || "the target") + " with " + attack.name + rolled;
    if (!secondRoll().length) flushMiss(); // nothing left to change it
  };

  const extras = again && ["miss", "damage"].includes(attackFlow.step) ? [stepButton("Another weapon or target", "quiet", () => { resetAttack(); drawAttack(); scrollToCard($("attack-card")); })] : [];
  if (attackFlow.step === "ready" && (edge.blind || edge.unseen)) parts.push(stepText("🌑 " + (edge.blind && edge.unseen ? "You and " + aim.name + " can't see each other: a normal roll."
    : edge.blind ? "You can't see " + aim.name + " from here: disadvantage. A light, or getting closer, helps." : aim.name + " can't see you from here: advantage."), "fineprint"));
  for (const note of attackFlow.notes ?? []) parts.push(stepText("✨ " + note, "fineprint"));
  if (attackFlow.step === "ready" && baseAttack.custom) {
    extras.push(stepButton("Remove " + baseAttack.name, "quiet", event => {
      if (!confirmTap(event.currentTarget, "Tap again to remove " + baseAttack.name)) return;
      storage.set(customKey(me), JSON.stringify(customAttacks(me).filter(entry => entry.name !== baseAttack.name)));
      attackFlow.index = 0;
      resetAttack();
      drawAttack();
    }));
  }
  if (attackFlow.step === "ready" && up) {
    parts.push(stepText(baseAttack.name + " is up (cast with a " + ORDINAL[attackFlow.level] + "-level slot): this attack uses no slot.", "fineprint"));
    extras.push(stepButton("Cast it again", "quiet", () => { lastingUp.delete(lastingKey); drawAttack(); }));
  } else if (attackFlow.step === "ready" && baseAttack.lasting && !attackFlow.spent) {
    extras.push(stepButton("It's already up — attack without a slot", "quiet", () => {
      lastingUp.set(lastingKey, attackFlow.level ?? baseAttack.slot);
      drawAttack();
    }));
  }
  if (attackFlow.step === "ready" && baseAttack.slot && levels.length && !up) {
    const pick = document.createElement("label");
    pick.className = "attack-target";
    pick.textContent = "Cast with";
    const levelSelect = document.createElement("select");
    levelSelect.append(...levels.map(level => new Option(
      ORDINAL[level] + "-level slot · " + resourceLeft(sheet, res, slotKey(level)) + " left"
        + (baseAttack.upcast && level > baseAttack.slot ? " · +" + (level - baseAttack.slot) + baseAttack.upcast.replace(/^1/, "") + " damage" : ""), String(level))));
    levelSelect.value = String(attackFlow.level);
    levelSelect.onchange = () => { attackFlow.level = Number(levelSelect.value); drawAttack(); };
    pick.append(levelSelect);
    parts.push(pick);
  }
  if (attackFlow.step === "ready" && blocked) {
    parts.push(stepText(blocked, waits ? "" : "is-miss"));
  } else if (attackFlow.step === "ready") {
    if (built.save) {
      if (once) parts.push(stepText(onceText, "is-miss"));
      parts.push(stepText("Each target tries a " + built.save + " to resist. The DM rolls those for them."));
      if (canFast && !once) parts.push(fastButton((baseAttack.slot ? "⚡ Cast it on " : "⚡ Use it on ") + (area ? attackFlow.area.size === 1 ? [...attackFlow.area][0] : attackFlow.area.size + " enemies" : target_) + " · " + built.damage, () => {
        attackFlow.fast = { rolled: true };
        markUsedOnce(me, baseAttack);
        fastDamage();
      }));
      parts.push(stepButton((canFast && !once ? "One roll at a time · " : "Roll damage · ") + built.damage, once || canFast ? "quiet" : "cta", event => {
          if (once && !confirmTap(event.currentTarget, "Tap again: use it anyway")) return;
          markUsedOnce(me, baseAttack);
          rollDamage();
        }));
    } else {
      if (baseAttack.perAction) parts.push(stepText(attackCountText(me, baseAttack), "fineprint attack-count"));
      const startToHit = () => {
        spend("hit");
        chargeUsed();
        if (baseAttack.perAction) countAttack(me, baseAttack.perAction);
        markUsedOnce(me, baseAttack);
        // Berserk: each attack costs her HP, hit or not.
        for (const option of chosenOptions.filter(option => option.selfDamage)) {
          attackFlow.notes = [...(attackFlow.notes ?? []), option.name + ": you take " + option.selfDamage + " damage for this attack"];
          if (hpRecord(me)) {
            adjustHp(me, -option.selfDamage, $("combat-status"));
            tellTable(me, "🩸 takes " + option.selfDamage + " damage (" + option.name + ")");
          }
        }
        // A Frenzy swing makes this rage a frenzy: exhaustion when it ends.
        if (baseAttack.whileRaging) storage.set(FRENZY_KEY(me), "1");
      };
      const landToHit = result => {
          attackFlow.toHit = result;
          attackFlow.crit = result.critical;
          attackFlow.step = result.critical ? "hit" : result.fumble ? "miss" : "rolled";
          // As at the table: the roll goes to the DM, who calls hit or miss.
          // A natural 20 or 1 needs no call.
          const target = $("attack-target").value;
          if (attackFlow.step === "rolled" && target && !area && backend.postAction && Array.isArray(state?.actions)) {
            const cast = baseAttack.slot && attackFlow.level ? " (" + ORDINAL[attackFlow.level] + "-level)" : "";
            const text = attackAskText(target, "with " + attack.name + cast + ", " + result.total + " to hit");
            const after = Math.max(0, ...(state.actions ?? []).map(action => Number(action.id) || 0));
            attackFlow.ask = { text, after, character: me };
            attackFlow.rolledAt = target; // the DM calls it against this enemy's AC: the damage goes there too
            attackFlow.step = "waiting";
            backend.postAction(room, me, text).then(sync).catch(() => { attackFlow.ask = null; attackFlow.step = "rolled"; drawAttack(); });
          }
          drawAttack();
      };
      if (once) parts.push(stepText(onceText, "is-miss"));
      const fast = canFast && !once;
      if (fast) parts.push(fastButton("⚡ Attack " + (area ? attackFlow.area.size + " enemies" : target_) + " · " + (built.auto ? built.damage : built.toHit) + (!built.auto && built.mode !== "normal" ? " (" + built.mode + ")" : ""), () => {
        startToHit();
        attackFlow.fast = { rolled: Boolean(built.auto) };
        if (built.auto) { fastDamage(); return; }
        rollToHit();
        rollNow();
      }), stepText(built.auto ? "One tap: rolls the damage and sends it." : "One tap: rolls to hit, then the damage if it lands." + (myInspiration() ? " Spending your ⭐? Roll one at a time." : ""), "fineprint"));
      const rollToHit = () => openDice(built.toHit, attack.name + " to hit", (total, result) => {
        // One roll per tap: a second tap on Roll before the tray closes is
        // a plain roll, never a silent swap of the one the card showed.
        dice.onResult = null;
        landToHit(result);
        setTimeout(closeDice, 1200);
      }, built.mode);
      const oneAtATime = fast ? "One roll at a time · " : "";
      if (built.auto) parts.push(stepText("This always hits: no d20, straight to damage."), stepButton((oneAtATime || "Roll damage · ") + built.damage, once || fast ? "quiet" : "cta", event => {
        if (once && !confirmTap(event.currentTarget, "Tap again: use it anyway")) return;
        startToHit();
        rollDamage();
      }));
      else parts.push(stepButton((oneAtATime || "Roll to hit · ") + built.toHit + (built.mode !== "normal" ? " (" + built.mode + ")" : ""), once || fast ? "quiet" : "cta", event => {
        if (once && !confirmTap(event.currentTarget, "Tap again: use it anyway")) return;
        startToHit();
        rollToHit();
      }));
      if (!built.auto) typedToHit = total => {
        if (area ? !attackFlow.area.size : !$("attack-target").value) return "Pick which enemy you're attacking on the Combat tab, then send it.";
        startToHit();
        landToHit({ total, natural: null, critical: false, fumble: false, mode: "normal", typed: true });
        return "";
      };
    }
  } else if (attackFlow.step === "waiting") {
    parts.push(stepText(attackFlow.toHit.total + " to hit" + rolledText(attackFlow.toHit) + ". Waiting for the DM to say hit or miss…", "is-big waiting-call"));
    if (attackFlow.fast) parts.push(stepText("If it hits, the damage rolls and goes to the DM by itself.", "fineprint"));
    extras.push(stepButton("Roll damage anyway", "quiet", rollDamage),
      stepButton("It missed", "quiet", () => {
        // Answer the waiting call itself, rather than a second "missed" line:
        // the DM's question closes and the swing counts once.
        const ask = attackFlow.ask;
        const line = ask && (state.actions ?? []).filter(action => Number(action.id) > ask.after && action.name === partyName(ask.character) && action.text === ask.text).at(-1);
        attackFlow.missTold = true;
        attackFlow.step = "miss";
        if (line && backend.editAction) backend.editAction(room, line.id, attackVerdictText(line.text, "miss")).then(sync).catch(() => {});
        drawAttack();
      }));
  } else if (attackFlow.step === "rolled") {
    // Players never see enemy AC, so there's no "does it hit?" to answer:
    // roll damage and send it; the DM's Hits to apply checks the roll against
    // the AC and flags a miss. "It missed" is there for when you know.
    parts.push(stepText(attackFlow.toHit.total + " to hit" + rolledText(attackFlow.toHit) + ". Roll damage and send it: the DM checks whether it hits.", "is-big"),
      stepButton("Roll damage · " + built.damage, "cta", rollDamage));
    extras.push(stepButton("It missed", "quiet", () => { attackFlow.step = "miss"; drawAttack(); }), ...secondRoll());
    goOn(); // a volley: its roll is checked against each one's AC with the damage
  } else if (attackFlow.step === "hit") {
    parts.push(stepText(attackFlow.crit ? "CRITICAL HIT! You rolled a 20: your damage dice are doubled."
      : attackFlow.ask ? "✓ HIT! The DM says your " + attackFlow.toHit.total + " gets through. Roll damage." : "Hit with " + attackFlow.toHit.total + "!", attackFlow.crit ? "is-crit" : "is-hit"),
      ...later.map(option => stepButton("➕ Add " + option.name + " (" + option.damage + ")", "ghost", () => {
        attackFlow.options.add(option.name);
        saveAttackOptions(me);
        drawAttack();
      })),
      stepButton((later.length ? options.some(option => laterOption(option) && isOn(option)) ? "⚡ Roll and send · " : "⚡ No extras: roll and send · " : "Roll damage · ") + built.damage, "cta", attackFlow.fast ? () => { attackFlow.fast.rolled = true; fastDamage(); } : rollDamage));
    extras.push(...secondRoll());
    if (!later.length) goOn();
  } else if (attackFlow.step === "miss") {
    tellMiss();
    parts.push(stepText(attackFlow.toHit?.fumble ? "You rolled a 1: that always misses."
      : attackFlow.ask ? "✗ MISS. The DM says your " + attackFlow.toHit.total + " doesn't get through." : "Miss.", "is-miss"),
      stepText(!backend.postAction || !Array.isArray(state?.actions) ? "" : attackFlow.missTold ? "The table sees the miss." : "The miss goes to the table when you move on.", "fineprint"), next);
    next.className = "cta";
    extras.push(...secondRoll());
  } else if (attackFlow.step === "damage") {
    const choiceNotes = chosenOptions.filter(option => option.choices).map(option => {
      const name = attackFlow.choice?.[option.name] ?? option.choices[0][0];
      const effect = option.choices.find(([choice]) => choice === name)?.[1];
      return " + " + name + (effect ? " (" + effect + ")" : "");
    }).join("");
    const detail = "with " + attack.name + choiceNotes + (baseAttack.slot && attackFlow.level ? " (" + ORDINAL[attackFlow.level] + "-level)" : "") + (built.save ? ", " + built.save
      : built.auto || !attackFlow.toHit ? ", always hits" : ", " + attackFlow.toHit.total + " to hit" + (attackFlow.crit ? ", critical" : ""));
    parts.push(stepText(attackFlow.damage + " " + (attack.type ?? "") + " damage" + (attackFlow.crit ? " (critical)" : ""), "is-big"));
    const target = select.value;
    if (area && backend.postAction && Array.isArray(state?.actions)) {
      // One roll, one hit report per enemy in the area.
      // A volley's roll is shared out: everyone ticked at the first send, and
      // nobody can be added after it.
      const waiting = attack.split && attackFlow.sent.length ? (attackFlow.shared ?? []).filter(name => !attackFlow.sent.includes(name)) : [...attackFlow.area].filter(name => !attackFlow.sent.includes(name));
      const few = Boolean(attack.split) && !attackFlow.sent.length && waiting.length < attack.split;
      const each = attack.split ? splitDamage(attackFlow.damage, attackFlow.sent.length ? attackFlow.shared.length : waiting.length) : attackFlow.damage;
      const send = stepButton(few ? "Tick " + attack.split + " or more targets above" : waiting.length ? "Send " + each + (attack.split ? " each" : "") + " to the DM · " + waiting.join(", ")
        : attackFlow.sent.length ? "Sent to " + attackFlow.sent.join(", ") : "Tick the targets above to send", "cta", async () => {
        send.disabled = true;
        // This roll and its sent list, taken now: Next attack or another
        // attack mid-batch starts a fresh flow, and must not get these.
        const damage = each;
        if (attack.split && !attackFlow.sent.length) attackFlow.shared = [...waiting];
        const sentList = attackFlow.sent;
        const inside = attackFlow.blastTold ? null : blastCaught();
        const shown = inside && blastLine(blastAim.blast, blastAim.from, blastAim.target, waiting, inside.friends);
        try {
          if (shown) { await backend.postAction(room, me, shown); attackFlow.blastTold = true; }
          for (const name of waiting) {
            await backend.postAction(room, me, withFeatRound(hitReportText(name, damage, detail), state));
            sentList.push(name);
          }
          sync();
          drawAttack();
        } catch (error) {
          send.disabled = false;
          send.textContent = error.message + " — tap to retry";
          drawAttack();
        }
      });
      send.disabled = !waiting.length || few;
      if (!attackFlow.fast || waiting.length) parts.push(send);
      if (attackFlow.sent.length) parts.push(stepText("Sent to the DM for " + attackFlow.sent.join(", ") + (attack.split ? ". The DM checks the roll against each one's AC." : ". Each makes the save; the DM rolls it. Missed someone? Tick them and send again."), "fineprint"));
    } else if (backend.postAction && Array.isArray(state?.actions)) {
      // One attack, one target: once sent, the same roll can't go to another
      // enemy (only an area spell's roll goes to several).
      const already = built.save ? attackFlow.sent.includes(target) : attackFlow.sent.length > 0;
      const send = stepButton(already ? "Sent to " + attackFlow.sent.join(", ") : target ? "Send " + attackFlow.damage + " to the DM · " + target : "Pick the target above to send", "cta", async () => {
        const name = $("attack-target").value;
        if (!name) { $("attack-target").focus(); return; }
        if (attackFlow.sent.includes(name) || (!built.save && attackFlow.sent.length)) return; // once
        send.disabled = true;
        try {
          await backend.postAction(room, me, withFeatRound(hitReportText(name, attackFlow.damage, detail), state));
          attackFlow.sent.push(name);
          sync();
          drawAttack();
        } catch (error) {
          send.disabled = false;
          send.textContent = error.message + " — tap to retry";
        }
      });
      send.disabled = !target || already;
      if (!attackFlow.fast || !already) parts.push(send); // sent by itself: the next swing takes its place
      if (attackFlow.sent.length) parts.push(stepText("Sent to the DM for " + attackFlow.sent.join(", ") + (built.save ? ". Pick another target to send the same roll." : "."), "fineprint"));
    } else {
      parts.push(stepText("Tell the DM: " + attackFlow.damage + " damage.", "fineprint"));
    }
    // Once the damage is with the DM, moving on is the next thing to do.
    const delivered = attackFlow.sent.length > 0 || !backend.postAction || !Array.isArray(state?.actions);
    if (delivered) { next.className = "cta"; parts.push(next); } else extras.push(next);
  }
  // A rare extra swing the DM allows (a feat or item not on the sheet): kept
  // out of the way, two taps.
  if (turnDone && (attackFlow.step === "miss" || attackFlow.step === "damage")) {
    extras.push(stepButton("Another attack (only if the DM allows it)", "quiet", event => {
      if (!confirmTap(event.currentTarget, "Tap again: an extra attack your DM allows")) return;
      resetAttack(); drawAttack();
    }));
  }
  steps.replaceChildren(...parts, ...moreFold(extras));
  if (attackFlow.fast && attackFlow.step === "damage" && !attackFlow.fast.sent) {
    attackFlow.fast.sent = true;
    for (const option of options.filter(isOn)) if (laterOption(option)) laterUsed.add(me + "@" + turnTag() + ":" + option.name);
    parts.find(part => part.tagName === "BUTTON" && /^Send /.test(part.textContent) && !part.disabled)?.click();
  }
  drawTurnGuide();
  // The last attack of the action is settled (missed, or its damage is with
  // the DM): take the player up to the turn card once, where End my turn (or
  // the bonus action left) is waiting.
  const settled = attackFlow.step === "miss" || (attackFlow.step === "damage" && (attackFlow.sent.length || !backend.postAction || !Array.isArray(state?.actions)));
  const tag = me + "@" + turnTag();
  if (settled && actionSpent(me) && turnEndShown !== tag && !$("attack-card").hidden && document.querySelector('[data-panel="combat"]')?.hidden === false) {
    turnEndShown = tag;
    setTimeout(() => scrollToCard($("combat-head"), TURN_CARD_GLIDE), 900); // after the "sent" line shows
  }
  drawTypedRoll();
}
$("attack-target").onchange = () => drawAttack();

const hitRetargets = new Map(); // hit action id → enemy id the DM pointed it at
function drawHitInbox() {
  const box = $("hit-inbox");
  const combat = state?.combat;
  if (!isHost || !combat || !encounterLoaded) { box.hidden = true; return; }
  const since = Number(storage.get("dnd-combat-start:" + room) ?? 0); // last action id before the fight
  const handled = handledHits();
  const pending = (state.actions ?? [])
    .map(action => ({ action, report: parseHitReport(action.text) }))
    .filter(({ action, report }) => report && !report.handled && !handled.has(action.id) && Number(action.id) > since);
  // To-hit rolls waiting for the DM's call: Hit or Miss, one tap, with the
  // armor check done. The player's card goes on to damage (or stops).
  const asks = (state.actions ?? [])
    .map(action => ({ action, ask: parseAttackAsk(action.text) }))
    .filter(({ action, ask }) => ask && !ask.verdict && !handled.has(action.id) && Number(action.id) > since);
  box.hidden = !pending.length && !asks.length;
  $("hit-inbox-title").textContent = asks.length ? "Call it: hit or miss?" + (pending.length ? " · Hits to apply" : "") : "Hits to apply";
  const askItems = asks.map(({ action, ask }) => {
    const item = document.createElement("li");
    item.className = "hit-ask";
    const target = enemies.find(enemy => enemy.name === ask.enemy);
    // Walls on the map give the enemy cover from the attacker.
    const cover = target && !mapMissing ? coverOn({ tokens: mapTokens, terrain: mapTerrain }, "pc:" + action.name, "en:" + target.id) : 0;
    const ac = target ? target.ac + cover : 0;
    const acText = "AC " + ac + (cover ? " (" + coverWord(cover) + ")" : "");
    const versus = target && ask.toHit !== null ? (ask.toHit >= ac ? " · " + ask.toHit + " vs " + acText + " ✓ hits" : " · " + ask.toHit + " vs " + acText + " ✗ misses") : "";
    const text = document.createElement("span");
    text.textContent = action.name.replace(/^The /, "") + " attacks " + ask.enemy + " " + ask.detail + versus;
    const call = async verdict => {
      const next = attackVerdictText(action.text, verdict);
      // Shown at once; kept only once the story line is saved, so a failed
      // call stays in the list to tap again (and the player isn't left waiting).
      state.actions = state.actions.map(entry => entry.id === action.id ? { ...entry, text: next } : entry);
      drawCombat();
      try {
        if (backend.editAction) await backend.editAction(room, action.id, next);
        storage.set(HANDLED_KEY(), JSON.stringify([...handledHits(), action.id].slice(-300)));
        if (verdict === "miss") addNarration(action.name.replace(/^The /, "") + " misses " + ask.enemy + ".");
      } catch (error) {
        state.actions = state.actions.map(entry => entry.id === action.id ? { ...entry, text: action.text } : entry);
        $("combat-status").textContent = "Couldn't send the call (" + error.message + "). Tap it again.";
        drawCombat();
      }
    };
    const buttons = document.createElement("div");
    buttons.className = "hit-buttons";
    const hit = document.createElement("button");
    hit.type = "button";
    hit.className = target && ask.toHit !== null && ask.toHit < ac ? "ghost" : "cta";
    hit.textContent = "Hit";
    hit.onclick = () => call("hit");
    const miss = document.createElement("button");
    miss.type = "button";
    miss.className = target && ask.toHit !== null && ask.toHit < ac ? "cta" : "ghost";
    miss.textContent = "Miss";
    miss.onclick = () => call("miss");
    buttons.append(hit, miss);
    item.append(text, buttons);
    return item;
  });
  $("hit-list").replaceChildren(...askItems, ...pending.map(({ action, report }) => {
    const item = document.createElement("li");
    // Sent at an enemy that's already down or isn't in this encounter (a
    // stale view, a typo): the DM can point it at one that's still standing.
    const named = enemies.find(enemy => enemy.name === report.enemy);
    // A picked enemy that has since gone down (another hit finished it) no
    // longer counts: the DM picks again.
    const picked = enemies.find(enemy => enemy.id === hitRetargets.get(action.id) && !enemyOut(enemy));
    if (!picked) hitRetargets.delete(action.id);
    const target = picked ?? named;
    let retarget = null;
    if (!named || enemyOut(named)) {
      retarget = document.createElement("select");
      retarget.className = "hit-retarget";
      retarget.setAttribute("aria-label", "Apply this hit to");
      retarget.append(new Option(named ? "Apply to… (" + named.name + " is down)" : "Apply to…", ""),
        ...enemies.filter(enemy => !enemyOut(enemy)).map(enemy => new Option(enemy.name, enemy.id)));
      retarget.value = picked?.id ?? "";
      retarget.onchange = () => {
        if (retarget.value) hitRetargets.set(action.id, retarget.value); else hitRetargets.delete(action.id);
        drawHitInbox();
      };
    }
    const text = document.createElement("span");
    // Walls on the map give the enemy cover from the attacker.
    const cover = target && !mapMissing ? coverOn({ tokens: mapTokens, terrain: mapTerrain }, "pc:" + action.name, "en:" + target.id) : 0;
    const ac = target ? target.ac + cover : 0;
    const acText = "AC " + ac + (cover ? " (" + coverWord(cover) + ")" : "");
    const versus = target && report.toHit !== null
      ? (report.crit ? " · critical" : report.toHit >= ac ? " · " + report.toHit + " vs " + acText + " ✓" : " · ⚠ " + report.toHit + " vs " + acText + " — a miss?")
      : "";
    text.textContent = action.name.replace(/^The /, "") + " hit " + report.enemy + " for " + report.amount
      + (report.detail ? " " + report.detail.replace(/, \d+ to hit|, critical/g, "") : "") + versus
      + (picked ? " → " + picked.name + " (HP " + picked.hp + "/" + picked.maxHp + ")"
        : target ? " (HP " + target.hp + "/" + target.maxHp + ")" : " — not in your encounter");
    const apply = document.createElement("button");
    apply.type = "button";
    apply.className = "danger-soft";
    apply.textContent = "Apply";
    // Pointed at a downed or unknown enemy with no standing one picked: the
    // hit would be lost, so it waits for a pick (or Dismiss).
    const needsPick = Boolean(retarget) && !picked;
    apply.disabled = !target || needsPick;
    const who = action.name.replace(/^The /, "");
    const how = report.detail.match(/^with ([^,]+)/)?.[1] ?? "";
    const hitEnemy = (amount, note = "") => {
      const before = enemies.find(enemy => enemy.id === target.id);
      enemies = enemies.map(enemy => enemy.id === target.id ? applyHp(enemy, -amount) : enemy); // just that one
      const after = enemies.find(enemy => enemy.id === target.id);
      // Marked with what this hit itself did (🩸 bloodied, 💀 down), so the TV
      // credits it and never a hit before a manual HP change.
      markHit(action, "applied", hitMark(before, after));
      addNarration(target.name + (amount ? " takes " + amount + " damage" : " takes no damage") + ", dealt by " + who + (how ? " with " + how : "") + note
        + (after?.hp === 0 && before?.hp > 0 ? " and goes down." : after && after.hp <= after.maxHp / 2 && before && before.hp > before.maxHp / 2 ? " and is bloodied." : "."));
      saveEncounter();
      drawEncounter();
    };
    apply.onclick = () => hitEnemy(report.amount);
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "quiet";
    dismiss.textContent = "Dismiss";
    dismiss.onclick = () => { markHit(action, "dismissed"); drawCombat(); };
    const buttons = document.createElement("div");
    buttons.className = "hit-buttons";
    buttons.append(apply);
    if (report.halfOnSave) {
      const half = document.createElement("button");
      half.type = "button";
      half.className = "ghost";
      half.textContent = "Saved: " + Math.floor(report.amount / 2);
      half.disabled = !target || needsPick;
      half.onclick = () => hitEnemy(Math.floor(report.amount / 2), " (saved for half)");
      buttons.append(half);
    }
    // The enemy's notes say it resists something (a swarm, a golem): one tap
    // for half, with the note right there so the DM can check the damage type.
    const resists = target ? String(target.abilities ?? "").match(/[^.;]*\bresist[^.;]*/i)?.[0].trim() ?? "" : "";
    // The hit's damage type, from the attacker's sheet ("Shadow Slash (E)" is
    // slashing): when the note names it, the resistance is certain.
    const damageType = attacksFor(state.party.findIndex(character => character.name === action.name)).find(attack => how.startsWith(attack.name))?.type ?? "";
    const resisted = Boolean(resists && damageType && new RegExp("\\b" + damageType + "\\b", "i").test(resists));
    if (resists && (!report.save || report.save.rider)) {
      const half = document.createElement("button");
      half.type = "button";
      half.className = resisted ? "cta" : "ghost";
      half.textContent = "Resists: " + Math.floor(report.amount / 2);
      half.title = resists;
      half.disabled = !target || needsPick;
      half.onclick = () => hitEnemy(Math.floor(report.amount / 2), " (resisted, half)");
      buttons.append(half);
      text.textContent += " · " + resists;
    }
    // One tap: roll the enemy's save against the spell's DC and apply the result.
    if (report.save && target && !needsPick) {
      const bonus = saveBonus(target, report.save.ability);
      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "cta";
      saveButton.textContent = "Roll " + report.save.ability + " save (" + (bonus >= 0 ? "+" : "") + bonus + ")" + (resisted ? " · resists " + damageType : "");
      saveButton.onclick = () => {
        if (report.save.rider) {
          // A maneuver: the damage lands either way; the save decides the effect.
          const outcome = enemySave(target, { ...report.save, amount: report.amount, half: false });
          const effect = report.save.effect || "the effect";
          hitEnemy(resisted ? Math.floor(report.amount / 2) : report.amount, (resisted ? " (resists " + damageType + ")" : "") + " (" + report.save.ability + " save " + outcome.total + " vs DC " + report.save.dc + ": "
            + (outcome.saved ? "saved, no " + effect : "failed, " + effect) + ")");
          $("combat-status").textContent = target.name + " rolled " + outcome.total + " on the " + report.save.ability + " save (DC " + report.save.dc + "): "
            + (outcome.saved ? "saved, no " + effect : "failed: " + effect) + ". " + (resisted ? Math.floor(report.amount / 2) + " damage applied (resists " + damageType + ")." : report.amount + " damage applied.");
          return;
        }
        const outcome = enemySave(target, { ...report.save, amount: report.amount, half: report.halfOnSave });
        const dealt = resisted ? Math.floor(outcome.damage / 2) : outcome.damage; // resistance halves after the save
        hitEnemy(dealt, " (" + report.save.ability + " save " + outcome.total + " vs DC " + report.save.dc + ": " + (outcome.saved ? "saved" : "failed") + (resisted ? ", resists " + damageType : "") + ")");
        $("combat-status").textContent = target.name + " rolled " + outcome.total + " on the " + report.save.ability + " save (DC " + report.save.dc + "): "
          + (outcome.saved ? "saved, " : "failed, ") + dealt + " damage applied" + (resisted ? " (resists " + damageType + ")" : "") + ".";
      };
      buttons.prepend(saveButton);
    }
    buttons.append(dismiss);
    item.append(text, ...(retarget ? [retarget] : []), buttons);
    return item;
  }));
  if ((pending.length || asks.length) && currentTab !== "combat") $("tab-combat").classList.add("has-news");
}

// The host rolls initiative for every character who hasn't (the whole party
// from one phone, or a player who stepped away): each with their sheet's
// initiative roll (advantage too), a plain d20 without one.
$("init-all").onclick = async () => {
  const button = $("init-all");
  button.disabled = true;
  const rolled = [];
  try {
    for (const entry of liveOrder().filter(item => item.kind === "pc" && item.initiative === null)) {
      const line = (sheets[entry.name]?.rolls ?? []).find(([label]) => /initiative/i.test(label))?.[1] ?? "";
      const result = roll(rollableFrom(line) || "d20", { mode: rollModeFrom(line) });
      if (!result) continue;
      await backend.combatInitiative(room, entry.character, result.total);
      state.combat = { ...state.combat, party: { ...state.combat.party, [entry.character]: result.total } };
      rolled.push(entry.name.replace(/^The /, "") + " " + result.total);
    }
    $("combat-status").textContent = rolled.length ? "Initiative: " + rolled.join(", ") + "." : "Everyone has rolled.";
    drawCombat();
    sync();
  } catch (error) {
    $("combat-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
async function setInitiative(character, value, status) {
  const number = Math.round(Number(value));
  if (String(value).trim() === "" || !Number.isFinite(number)) {
    status.textContent = "Enter your initiative total.";
    return;
  }
  try {
    await backend.combatInitiative(room, character, number);
    state.combat = { ...state.combat, party: { ...state.combat.party, [character]: number } };
    status.textContent = "Initiative " + number + " recorded.";
    drawCombat();
    sync();
  } catch (error) {
    status.textContent = error.message;
  }
}
$("init-roll").onclick = () => openDice(initiativeExpression(), "Initiative", async total => {
  dice.onResult = null; // one initiative per tap
  await setInitiative(myIndex(), total, $("dice-status"));
  setTimeout(closeDice, 1500); // recorded: back to the fight
}, initiativeMode());
$("combat-init").onsubmit = event => {
  event.preventDefault();
  setInitiative(myIndex(), $("init-value").value, $("init-status"));
  $("init-value").value = "";
};
// A player ends their own turn with a story line; the DM's phone (which
// runs the turn order) sees it and moves to the next turn.
const END_TURN = "⏭️ ends their turn";
// Passing the turn goes through the database (migration 0009, or the local
// server), so it works even when the DM's phone is asleep. Until 0009 runs,
// it falls back to asking the DM's phone with a story line.
let passTurnFallback = false;
let passTurnTimer;
$("combat-ask").onclick = () => {
  showTab("moves");
  askClaude("It's my turn in this fight. What are my best options this turn?");
};
$("combat-end-turn").onclick = async () => {
  flushMiss();
  const button = $("combat-end-turn");
  const me = Number($("character").value);
  const left = heldNow() === "left";
  button.disabled = true;
  button.textContent = "Passing the turn…";
  $("combat-status").textContent = "";
  clearTimeout(passTurnTimer);
  try {
    if (backend.combatPassTurn && !passTurnFallback) {
      try {
        const next = await backend.combatPassTurn(room, me);
        state.combat = { ...state.combat, turn: next.turn, round: next.round };
        // Passing a turn leaves no post, and a fight left mid-round last time
        // starts again only on one: say it in the story (fightLeftOff).
        if (left) await backend.postAction(room, me, END_TURN).catch(() => {});
        drawCombat();
        sync();
        return;
      } catch (error) {
        if (!/could not find the function/i.test(error.message)) throw error;
        passTurnFallback = true;
      }
    }
    await backend.postAction(room, me, END_TURN);
    sync();
    // If the DM's phone doesn't pick it up, say so instead of spinning forever.
    passTurnTimer = setTimeout(() => {
      if (state?.combat?.turn !== "pc:" + me) return;
      button.disabled = false;
      button.textContent = "End my turn ▶";
      $("combat-status").textContent = "The DM's phone hasn't moved the turn on. It needs the app open, or the DM can tap Next turn.";
    }, 8000);
  } catch (error) {
    button.disabled = false;
    button.textContent = "End my turn ▶";
    $("combat-status").textContent = error.message;
    sync();
  }
};
// ── Ready (5e): a trigger and an action, taken with your reaction when the
// trigger happens before your next turn; it lapses when that turn starts.
// Delay (a common table rule, not in the 2014 rules): act after the next
// creature in the order instead. ──
const READY_KEY = index => "dnd-ready:" + room + ":" + index;
// Has the character's next turn begun since they readied (in a later round)?
// From the order, so a phone that slept through that turn still knows.
function readyLapsed(held, combat, me) {
  if (!held || !combat || held.fight !== fightTag(combat)) return true;
  return legendaryStamp(combatOrder(combat, state?.party ?? []), combat.turn, combat.round, "pc:" + me) > held.round;
}
function drawReadied(combat, me, myTurn) {
  const held = me === null ? null : readJson(READY_KEY(me), null);
  // Your next turn has come: the readied action lapses.
  if (held && readyLapsed(held, combat, me)) storage.remove(READY_KEY(me));
  const now = me === null ? null : readJson(READY_KEY(me), null);
  $("ready-held").hidden = !now || myTurn;
  if (now) $("ready-text").textContent = "🕒 Readied: " + now.text + (reactionUsed(me) ? " (your reaction is used: it can't go off until it's back)" : "");
  $("ready-go").disabled = Boolean(now) && reactionUsed(me);
}
$("ready-open").onclick = () => { $("ready-form").hidden = !$("ready-form").hidden; if (!$("ready-form").hidden) $("ready-when").focus(); };
$("ready-form").onsubmit = event => {
  event.preventDefault();
  const me = myIndex();
  const when = $("ready-when").value.trim();
  const act = $("ready-do").value.trim();
  if (me === null || !when || !act || !state?.combat) return;
  const text = act + " — when " + when;
  storage.set(READY_KEY(me), JSON.stringify({ text, round: state.combat.round, fight: fightTag(state.combat) }));
  tellTable(me, "🕒 readies an action: " + text);
  $("ready-form").hidden = true;
  $("ready-when").value = $("ready-do").value = "";
  $("combat-end-turn").click();
};
$("ready-go").onclick = () => {
  const me = myIndex();
  const held = me === null ? null : readJson(READY_KEY(me), null);
  if (held && readyLapsed(held, state?.combat, me)) { storage.remove(READY_KEY(me)); drawCombat(); return; }
  if (!held || reactionUsed(me)) return;
  setReaction(me, true);
  storage.remove(READY_KEY(me));
  tellTable(me, "⚡ takes the readied action: " + held.text);
  drawCombat();
};
$("ready-drop").onclick = () => {
  const me = myIndex();
  if (me !== null) storage.remove(READY_KEY(me));
  drawCombat();
};
$("delay-turn").onclick = async () => {
  const me = myIndex();
  const order = liveOrder();
  const at = order.findIndex(entry => entry.key === "pc:" + me);
  const after = [...order.slice(at + 1), ...order.slice(0, at)].filter(entry => entry.status !== "down" && Number.isFinite(entry.initiative));
  // Initiative is whole numbers: past a tie, the delay goes after the whole
  // tied group, so it names the last of them (that's who you really follow).
  const first = after[0];
  const next = first ? after.filter(entry => entry.initiative === first.initiative).at(-1) : null;
  if (me === null || at < 0 || !next) { $("combat-status").textContent = "There's nobody to wait for."; return; }
  $("delay-turn").disabled = true;
  try {
    tellTable(me, "⏳ delays their turn until after " + next.name);
    // Pass first (so the turn goes to them), then go just after them.
    await $("combat-end-turn").onclick();
    await backend.combatInitiative(room, me, Math.max(-10, next.initiative - 1));
    sync();
  } catch (error) {
    $("combat-status").textContent = error.message;
  } finally {
    $("delay-turn").disabled = false;
  }
};
let advancing = false;
async function handleTurnEnds() {
  if (!isHost || !state?.combat || advancing) return;
  const key = "dnd-turn-handled:" + room;
  const handled = storage.get(key);
  const started = storage.get("dnd-combat-start:" + room);
  if (handled === null && started === null) {
    // First look at this fight on this phone: only react to turns ended from now on.
    storage.set(key, String(Math.max(0, ...(state.actions ?? []).map(action => Number(action.id) || 0))));
    return;
  }
  // Never older than the start of this fight, so a turn ended in an earlier
  // fight can't skip someone now.
  const since = Math.max(Number(handled ?? 0), Number(started ?? 0));
  const ends = (state.actions ?? []).filter(action => action.text === END_TURN && Number(action.id) > since);
  if (!ends.length) return;
  const newest = String(Math.max(...ends.map(action => Number(action.id))));
  const current = state.combat.turn;
  if (!ends.some(action => current === "pc:" + action.character)) {
    storage.set(key, newest);
    return;
  }
  advancing = true;
  try {
    // Mark it handled only once the turn has moved on; a failed publish is
    // retried on the next sync.
    if (await stepTurn(1)) storage.set(key, newest);
  } finally {
    advancing = false;
  }
}

async function stepTurn(direction) {
  const { turn, round } = nextTurn(liveOrder(), state.combat.turn, state.combat.round, direction);
  for (const id of ["combat-advance", "combat-prev"]) $(id).disabled = true;
  try {
    await publishCombat({ turn, round });
    $("combat-status").textContent = "";
    return true;
  } catch (error) {
    $("combat-status").textContent = error.message;
    return false;
  } finally {
    for (const id of ["combat-advance", "combat-prev"]) $(id).disabled = false;
  }
}
// Stop mid-fight and pick it up another night (src/encounter.js pauseScene).
// Pause posts a marker and everything waits: the AI DM on this screen and on
// the server, the chimes, the turn clock. Picking it up posts where everyone
// stands and calls whoever is up. Both are the app's own words: no Claude call.
const turnName = () => liveOrder().find(entry => entry.key === state?.combat?.turn)?.name ?? "";
let holding = false;
async function holdFight(text, note) {
  if (holding || !isHost || !state?.combat || ended) return false;
  holding = true;
  drawPause();
  try {
    await backend.postScene(room, text);
    setText("combat-status", note);
    await sync();
    return true;
  } catch (error) {
    setText("combat-status", error.message);
    return false;
  } finally {
    holding = false;
    drawPause();
    drawTurnBar();
  }
}
// This fight's posts since it began, for the TV's "last time" and a phone's
// "where you left off": the room keeps only its newest 40, so the table's log
// is read once per stop, and the room's posts serve until it arrives.
const fightLogAt = { key: "", posts: null };
function heldPosts() {
  const key = room + "/" + turnHeld();
  if (fightLogAt.key !== key) {
    Object.assign(fightLogAt, { key, posts: null });
    if (backend.sessionLog && !isPractice()) backend.sessionLog(room).then(log => {
      if (fightLogAt.key !== key || !Array.isArray(log?.actions)) return;
      fightLogAt.posts = fightPosts(log.actions, state?.combat, state?.fightEnd);
      drawBoardHold(); drawCombat();
    }).catch(() => {});
  }
  return fightLogAt.posts ?? fightPosts(state?.actions ?? [], state?.combat, state?.fightEnd);
}
// "Where you left off", on the Combat tab while the fight is on hold.
function drawLeftOff(held, order) {
  const box = $("left-off");
  box.hidden = !held || boardMode || ended;
  $("left-play").hidden = box.hidden || isHost || held !== "left" || !playsHere() || !onHold();
  if (box.hidden) return;
  const combat = state.combat, me = myIndex();
  const fighters = fightersIn(state.party, combat, index => isSittingOut(combat, index));
  const mine = !isHost && playsHere() && fighters.some(entry => entry.index === me);
  const posts = heldPosts();
  const row = (label, text) => { const item = element("li", ""); item.append(element("b", "", label), element("span", "", text)); return item; };
  const rows = [];
  if (isHost) {
    const present = hereSet();
    const names = list => list.map(entry => entry.name.replace(/^The /, "")).join(", ");
    const inRoom = fighters.filter(entry => present.has(entry.index)), away = fighters.filter(entry => !present.has(entry.index));
    if (Array.isArray(state.here)) rows.push(row("Phones here", !inRoom.length ? "None yet" : away.length ? names(inRoom) + ". Not yet: " + names(away) : "Everyone in the fight"));
  } else if (mine) {
    const sheet = sheets[partyName(me)] ?? {};
    const did = lastMove(posts, partyName(me));
    if (did) rows.push(row("Last move", did));
    const on = Object.entries(activeConditions()).map(([name, level]) => conditionLabel(name, level));
    if (readRes(me).raging) on.unshift("Raging");
    if (on.length) rows.push(row("On you", on.join(", ")));
    const left = whatsLeft(sheet, readRes(me));
    if (left.length) rows.push(row("You have", left.join(" · ")));
  }
  const up = order.filter(entry => entry.kind === "enemy" && entry.status !== "down");
  if (up.length) rows.push(row("Still up", up.map(entry => entry.name + (entry.status === "bloodied" ? " (" + foeLook(entry) + ")" : "")).join(", ")));
  renderInto($("left-rows"), rows);
  const beats = lastTimeBeats(posts, (state.party ?? []).map(member => member.name));
  $("left-story").hidden = !beats.length;
  renderInto($("left-beats"), beats.map(beat => { const item = element("li", ""); item.append(element("b", "", beat.title), element("span", "", (beat.round ? "Round " + beat.round + " · " : "") + beat.line)); return item; }));
}
const pauseFight = () => holdFight(pauseScene(state.combat, turnName()), "Paused. Nothing moves until you pick the fight back up, tonight or next week.");
const pickUpFight = () => holdFight(resumeScene({
  combat: state.combat, up: turnName(), party: state.party, hp: state.hp,
  story: storyLeftOff(state.scenes)?.text ?? ""
}), "");
$("left-play").onclick = () => { playingOn = turnHeld(); drawCombat(); drawAttack(); };
$("combat-pause").onclick = () => heldNow() ? pickUpFight() : pauseFight();
function drawPause() {
  const held = heldNow();
  const button = $("combat-pause");
  button.hidden = !isHost || ended || !state?.combat?.turn;
  button.disabled = holding;
  setText("combat-pause", held ? "▶️ Pick the fight back up" : "⏸️ Pause the fight");
  button.className = (held ? "cta" : "ghost") + " combat-stop";
  $("combat-dm").hidden = !isHost || Boolean(held); // one thing to do: pick it back up
  $("combat-held").hidden = !held;
  if (held) setText("combat-held", isHost ? "⏸️ Nothing moves until you pick it back up. The TV is showing the last time you fought." : "⏸️ Paused, just as you left it. The DM starts it again.");
}
// Paused or picked back up, seen on any screen: the bar and the button follow,
// and whoever is up gets their call now (their turn may have come first).
function fightHoldChanged(previous, previousCached) {
  if (!previous?.combat || !state.combat) return;
  const held = heldNow();
  if (fightHeld(previous) === held) return;
  drawCombat();
  if (!held && !previousCached && playsHere() && state.combat.turn === "pc:" + myIndex()) alertMe("turn", "The fight is back on.");
}
$("combat-advance").onclick = () => stepTurn(1);
$("combat-stop").onclick = () => {
  if (state?.combat && confirmTap($("combat-stop"), "Tap again to end combat for everyone")) toggleCombat();
};
$("combat-finish").onclick = () => {
  if (state?.combat && confirmTap($("combat-finish"), "Tap again to end combat for everyone")) toggleCombat();
};
$("combat-prev").onclick = () => stepTurn(-1);
$("enc-combat").onclick = () => {
  if (state?.combat && !state?.combatUnavailable && !confirmTap($("enc-combat"), "Tap again to end combat for everyone")) return;
  toggleCombat();
};
// How long a won fight's last frame stays up before combat ends: longer than
// the TV's poll, with room for one missed read.
const FINAL_FRAME_MS = 4000;
async function toggleCombat() {
  if (state?.combatUnavailable) {
    $("enc-combat-status").textContent = "Combat needs a one-time database update: run supabase/migrations/0004_dnd_combat.sql in the Supabase SQL editor.";
    return;
  }
  $("enc-combat").disabled = true;
  try {
    if (state.combat) {
      clearTimeout(combatTimer); // a pending enemy update mustn't reopen the fight
      // A won fight: publish the last frame (every enemy out) and hold it a
      // moment, so the TV sees the final blow and the victory before the end.
      if (enemies.length && enemies.every(enemyOut)) {
        $("enc-combat-status").textContent = "Ending combat…";
        await publishCombat().catch(() => {});
        await new Promise(resolve => setTimeout(resolve, FINAL_FRAME_MS));
      }
      await backend.combatEnd(room);
      state.combat = null;
      endRages();
      $("enc-combat-status").textContent = "Combat ended.";
      drawCombat();
    } else {
      // Enemies who haven't rolled get initiative now.
      enemies = freshFight(enemies).map(enemy => enemy.initiative === null
        ? { ...enemy, initiative: roll("d20" + (enemy.init >= 0 ? "+" : "") + enemy.init).total } : enemy);
      saveEncounter(); // keeps the rolls with the table too
      storage.set("dnd-combat-start:" + room, String(Math.max(0, ...(state.actions ?? []).map(action => Number(action.id) || 0))));
      await publishCombat({ round: 1, turn: null, reset: true });
      // A new fight starts on a clear map with everyone placed.
      if (backend.resetMap && !mapMissing) {
        await backend.resetMap(room).catch(() => {});
        mapTokens = {};
        forgetFog();
        // The AI DM's layout for this fight, when it drew one; otherwise everyone is placed by zone.
        const layout = aiDmLayout;
        aiDmLayout = null;
        (layout ? layOutFight(layout).catch(() => false) : Promise.resolve(false)).then(done => done || placeEveryone()).catch(() => {});
      }
      drawEncounter();
      showTab("combat");
    }
    sync();
  } catch (error) {
    // Shown on both cards: the DM may have tapped either one.
    $("enc-combat-status").textContent = $("combat-status").textContent = error.message;
  } finally {
    $("enc-combat").disabled = false;
  }
}

// What else an enemy's hit does (the Assassin's poison, a wolf's trip): roll
// the extra damage (doubled on a crit) and offer it whole or halved for a
// save the player makes; an effect-only rider just says what to ask for.
// ── Open rulings: an enemy's hit the app couldn't settle on its own (rage, an
// unsure AC, a rider's save). Kept on this phone, not only on the enemy card,
// so a reload or a redraw doesn't lose them: the AI DM card shows each one with
// its buttons, and the autopilot waits until they're settled. ──
const RULINGS_KEY = () => "dnd-rulings:" + room;
const rulingRows = new Map(); // ruling id → { choose(i) } while its card row is on screen
const openRulings = () => readJson(RULINGS_KEY(), []);
function saveRulings(list) {
  storage.set(RULINGS_KEY(), JSON.stringify(list.slice(-20)));
  drawAiDmRulings();
}
// The fight's turn a ruling was made on: the autopilot waits only on the
// current turn's rulings. One left over from an earlier turn (the turns were
// moved on by hand) stays on the card for the host but doesn't stop the fight.
const rulingTurn = () => state?.combat?.turn ? state.combat.turn + "@" + state.combat.round : null;
function addRuling(ruling, choose) {
  rulingRows.set(ruling.id, { choose });
  saveRulings([...openRulings().filter(other => other.id !== ruling.id), { ...ruling, turn: rulingTurn(), made: Date.now() }]);
}
function settleRuling(id) {
  rulingRows.delete(id);
  const ruling = openRulings().find(entry => entry.id === id);
  if (ruling) saveRulings(openRulings().filter(entry => entry.id !== id));
  // A reaction ask settled here is settled for the server's autopilot too.
  if (ruling?.ask && !usedNow()?.settled?.includes(ruling.ask)) usedSave(shared => usedSettle(shared, { id: ruling.ask, index: ruling.index }, false));
}
// From the AI DM card: the enemy card's own button when it's on screen (so it
// shows what was chosen), or the same HP change directly after a reload.
function resolveRuling(id, option) {
  const ruling = openRulings().find(entry => entry.id === id);
  if (!ruling) return;
  const row = rulingRows.get(id);
  if (row) { row.choose(option); return; }
  const chosen = ruling.options[option];
  settleRuling(id);
  if (chosen?.condition) applyCondition(ruling.index, chosen.condition, ruling.source);
  // Shield made it a miss: nothing the hit carried lands either.
  if (chosen?.reaction === "Shield") {
    recordShield(ruling.index);
    for (const other of openRulings().filter(entry => entry.hit === ruling.hit)) settleRuling(other.id);
  }
  if (chosen?.reaction === "Uncanny Dodge") markReacted(ruling.index);
  // A Counter that rolled high enough: the hit and all it carried are gone.
  if (chosen?.reaction === "Counter") {
    markReacted(ruling.index);
    for (const other of openRulings().filter(entry => entry.hit === ruling.hit)) settleRuling(other.id);
    addNarration(ruling.who + " counters: " + ruling.source + " is turned aside.");
  }
  if (!chosen?.amount) return;
  if (chosen.reaction === "Uncanny Dodge") dodgeHit(ruling.hit);
  // A rider of a hit already halved by Uncanny Dodge is halved too.
  const amount = !ruling.reaction && hitDodged(ruling.hit) ? Math.floor(chosen.amount / 2) : chosen.amount;
  addNarration(ruling.source + " deals " + ruling.who + " " + amount + " damage" + (chosen.note ?? "") + (amount !== chosen.amount ? " (Uncanny Dodge)" : "") + ".");
  const sameHit = hitLanded(ruling.hit);
  landHit(ruling.hit);
  adjustHp(ruling.index, -amount, $("ai-dm-status"), { sameHit, crit: Boolean(ruling.crit), hit: ruling.hit });
}
// The condition an enemy's rider names, if any ("knocked prone" → Prone).
const RIDER_CONDITIONS = ["Prone", "Poisoned", "Grappled", "Restrained", "Frightened", "Blinded", "Deafened", "Charmed", "Incapacitated", "Stunned", "Paralyzed", "Petrified", "Unconscious"];
const riderCondition = effect => RIDER_CONDITIONS.find(name => new RegExp("\\b" + name + "\\b", "i").test(String(effect ?? ""))) ?? null;
// Puts a condition on a character from the DM's phone: a story line that the
// character's phone picks up ("is Prone ⤵️ (Guard's Shield Bash)").
function applyCondition(index, name, source) {
  if (!conditionByName[name]) return;
  tellTable(index, "is " + name + " " + conditionByName[name].icon + (source ? " (" + source + ")" : ""));
}
const rulingId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// A hit's weapon damage and its rider are one hit (one death-save failure at
// 0 HP), whichever is settled first and whether or not the page reloaded in
// between: which hits have already dealt damage is kept with the rulings.
const LANDED_KEY = () => "dnd-landed:" + room;
// Hits halved by Uncanny Dodge: their riders' damage is halved too.
const DODGED_KEY = () => "dnd-dodged:" + room;
const hitDodged = id => Boolean(id) && readJson(DODGED_KEY(), []).includes(id);
function dodgeHit(id) {
  if (!id || hitDodged(id)) return;
  storage.set(DODGED_KEY(), JSON.stringify([...readJson(DODGED_KEY(), []), id].slice(-40)));
}
const hitLanded = id => Boolean(id) && readJson(LANDED_KEY(), []).includes(id);
function landHit(id) {
  if (!id || hitLanded(id)) return;
  storage.set(LANDED_KEY(), JSON.stringify([...readJson(LANDED_KEY(), []), id].slice(-40)));
}
function drawAiDmRulings() {
  const list = openRulings();
  const box = $("ai-dm-ruling");
  if (!box) return;
  box.hidden = !list.length;
  box.replaceChildren(...(list.length ? [element("strong", "", "Your ruling")] : []), ...list.map(ruling => {
    const item = document.createElement("div");
    item.className = "ai-dm-ruling-item";
    const buttons = document.createElement("div");
    buttons.className = "action-row";
    ruling.options.forEach((option, index) => {
      const button = element("button", index ? "ghost" : "danger-soft", option.label);
      button.type = "button";
      button.onclick = () => resolveRuling(ruling.id, index);
      buttons.append(button);
    });
    const skip = element("button", "quiet", "Dismiss");
    skip.type = "button";
    skip.onclick = () => settleRuling(ruling.id);
    buttons.append(skip);
    item.append(element("p", "", ruling.text), buttons);
    return item;
  }));
}

// A rider's saving throw as a roll the autopilot can ask the target for
// (options[0] is a failed save, options[1] a success).
const riderSave = rider => ABILITY_FULL[String(rider.save ?? "").toUpperCase()] && Number(rider.dc) > 0
  ? { roll: ABILITY_FULL[String(rider.save).toUpperCase()] + " save", target: { kind: "DC", value: Number(rider.dc) } } : null;
function riderRow(rider, critical, index, who, source, landed = { done: false }) {
  const box = document.createElement("div");
  box.className = "apply-row rider-row";
  const text = document.createElement("span");
  text.className = "fineprint";
  const saveText = rider.save ? "DC " + rider.dc + " " + rider.save + " save" : "";
  if (!rider.damage) {
    text.textContent = "Plus: " + who + " makes a " + saveText + " or " + (rider.effect ?? "suffers the effect") + ". Ask them to roll it.";
    box.append(text);
    // An effect that is a condition ("knocked prone", "poisoned until…"): one
    // tap puts it on the character (their phone shows it and reminds them).
    const condition = riderCondition(rider.effect);
    if (!condition || !saveText) return box;
    const status = element("span", "fineprint", "");
    const failed = element("button", "danger-soft", "Failed: " + condition);
    const saved = element("button", "ghost", "Saved");
    failed.type = saved.type = "button";
    const ruling = { id: rulingId(), hit: landed.id, index, who, source, text: source + " → " + who + ": " + text.textContent, options: [{ label: "Failed: " + condition, amount: 0, condition }, { label: "Saved", amount: 0 }], save: riderSave(rider) };
    const settle = (chosen, note) => {
      settleRuling(ruling.id);
      failed.disabled = saved.disabled = true;
      chosen.classList.add("is-chosen");
      status.textContent = note;
    };
    failed.onclick = () => { settle(failed, who + " is " + condition + "."); applyCondition(index, condition, source); };
    saved.onclick = () => settle(saved, who + " saved.");
    box.append(failed, saved, status);
    addRuling(ruling, option => [failed, saved][option]?.click());
    return box;
  }
  const extra = roll(critical ? critExpression(rider.damage) : rider.damage);
  const type = rider.type ? " " + rider.type : "";
  // Evasion on the target's sheet: half on a failed Dex save, none on a success.
  const owed = saveDamage(extra.total, rider, state?.party?.[index]?.moves);
  text.textContent = "Plus " + extra.total + type + " [" + extra.breakdown + "]" + (saveText ? ": " + who + " makes a " + saveText
    + (owed.evasion ? " (Evasion: half on a failure, none on a success)." : rider.half ? ", half on a success." : ", none on a success.") : ".");
  const status = document.createElement("span");
  status.className = "fineprint";
  const ruling = { id: rulingId(), hit: landed.id, index, who, source, text: source + " → " + who + ": " + text.textContent, options: [] };
  const give = (rolled, note, chosen) => {
    // The hit was halved by Uncanny Dodge: so is what it carried.
    const dodged = hitDodged(landed.id);
    const amount = dodged ? Math.floor(rolled / 2) : rolled;
    if (dodged) note += " (Uncanny Dodge)";
    settleRuling(ruling.id);
    for (const button of box.querySelectorAll("button")) button.disabled = true;
    chosen?.classList.add("is-chosen");
    status.textContent = "Applied " + amount + type + " to " + who + ".";
    addNarration(source + " deals " + who + " " + amount + type + " damage" + note + ".");
    const sameHit = landed.done || hitLanded(landed.id); // the weapon damage of this hit went in first
    landed.done = true;
    landHit(landed.id);
    adjustHp(index, -amount, status, { sameHit, hit: landed.id });
    return amount;
  };
  const full = document.createElement("button");
  full.type = "button";
  full.className = "danger-soft";
  const failedAmount = saveText ? owed.failed : extra.total;
  full.textContent = (saveText ? "Failed: " : "Apply ") + failedAmount + type;
  full.onclick = () => give(failedAmount, saveText ? " (failed the save" + (owed.evasion ? ", Evasion halves it)" : ")") : "", full);
  box.append(text, full);
  if (saveText) {
    const saved = document.createElement("button");
    saved.type = "button";
    saved.className = "ghost";
    const amount = owed.saved;
    saved.textContent = "Saved: " + amount;
    saved.onclick = () => amount ? give(amount, " (saved for half)", saved) : (settleRuling(ruling.id), status.textContent = who + " saved: no" + type + " damage" + (owed.evasion ? " (Evasion)" : "") + ".", saved.disabled = full.disabled = true, saved.classList.add("is-chosen"));
    box.append(saved);
    ruling.options = [{ label: "Failed: " + failedAmount + type, amount: failedAmount, note: " (failed the save" + (owed.evasion ? ", Evasion halves it)" : ")") }, { label: "Saved: " + amount, amount, note: " (saved for half)" }];
    ruling.save = riderSave(rider);
    addRuling(ruling, option => [full, saved][option]?.click());
  } else {
    ruling.options = [{ label: "Apply " + extra.total + type, amount: extra.total, note: "" }];
    addRuling(ruling, option => [full][option]?.click());
    // Extra damage with no save is part of the hit: Run turn applies it with
    // the weapon damage, so the autopilot isn't left waiting on a tap.
    box.applyNow = () => give(extra.total, "", full);
  }
  box.append(status);
  return box;
}

// ── To narrate (DM only): what the app resolved, one tap from the update box. ──
const narrateKey = () => "dnd-narrate:" + room;
function addNarration(line) {
  storage.set(narrateKey(), JSON.stringify([...readJson(narrateKey(), []), line].slice(-20)));
  drawNarration();
}
function drawNarration() {
  const lines = isHost ? readJson(narrateKey(), []) : [];
  $("narrate").hidden = !lines.length;
  $("narrate-count").textContent = lines.length ? String(lines.length) : "";
  $("narrate-list").replaceChildren(...lines.map((line, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = line;
    button.onclick = () => {
      setDraft([$("draft").value.trim(), line].filter(Boolean).join(" "));
      $("manual-controls").open = true;
      storage.set(narrateKey(), JSON.stringify(readJson(narrateKey(), []).filter((_, other) => other !== index)));
      drawNarration();
    };
    item.append(button);
    return item;
  }));
}
$("narrate-clear").onclick = () => { storage.remove(narrateKey()); drawNarration(); };

// ── Encounter tracker (DM only, kept on this device) ──
const TEMPLATE_KEY = "dnd-enemy-templates";
const encounterKey = () => "dnd-encounter:" + room;
const readJson = (key, fallback) => { try { return JSON.parse(storage.get(key) ?? "null") ?? fallback; } catch { return fallback; } };
// A boss's legendary actions used this round, kept on the host's phone.
const LEGENDARY_KEY = () => "dnd-legendary:" + room;
const legendaryUsed = new Map(readJson(LEGENDARY_KEY(), []));
// The round each boss's lair last acted, kept on the host's phone.
const LAIR_KEY = () => "dnd-lair:" + room;
const lairUsed = new Map(readJson(LAIR_KEY(), []));
// Each read with what the table keeps (the server's autopilot uses them too):
// the later record wins, so a hand-over never gives a use back.
const legendaryRecord = id => laterLegendary(legendaryUsed.get(id), usedNow()?.legendary?.[id]);
const lairRecord = id => laterRound(lairUsed.get(id), usedNow()?.lair?.[id]);
let enemies = [];
let encounterLoaded = false;
const savedTemplates = () => readJson(TEMPLATE_KEY, []);
// The encounter is kept on this phone and, on the hosted app, saved with the
// table (host only, migration 0008) so the DM can switch devices mid-session.
// Which copy wins is decided by whether this device has a change the table
// hasn't confirmed yet (":dirty"), never by comparing this phone's clock with
// the server's: they can be minutes apart, and a reload in the save window
// used to put the old enemies back.
let encounterTimer;
let encounterCloud = true;
let encounterEdits = 0; // bumps on every change, so a slow save can't mark a newer one as saved
const encounterDirtyKey = () => encounterKey() + ":dirty";
// Which recharge moves an enemy has used (attack indexes), kept on the enemy
// so a reload or another device knows.
function setSpent(id, spent) {
  const now = enemies.find(enemy => enemy.id === id);
  if (!now || JSON.stringify(now.spent ?? []) === JSON.stringify(spent)) return;
  enemies = enemies.map(enemy => enemy.id === id ? { ...enemy, spent } : enemy);
  saveEncounter();
}
// The round an enemy took its turn (enemyTurnCheck), with what its turn used up.
function setTurnTaken(id, spent, round) {
  const now = enemies.find(enemy => enemy.id === id);
  if (!now) return;
  enemies = enemies.map(enemy => enemy.id === id ? { ...enemy, spent, ran: round } : enemy);
  saveEncounter();
}
function markSpent(id, attackIndex) {
  const now = enemies.find(enemy => enemy.id === id);
  if (now && !(now.spent ?? []).includes(attackIndex)) setSpent(id, [...(now.spent ?? []), attackIndex]);
}
function saveEncounter() {
  // A boss at half HP for the first time: its next phase, told to the table,
  // and its recharge moves come back.
  if (isHost && state?.combat && enemies.some(phaseDue)) {
    for (const enemy of enemies.filter(phaseDue)) backend.postScene?.(room, phaseLine(enemy)).then(() => sync()).catch(() => {});
    enemies = enemies.map(enemy => phaseDue(enemy) ? { ...enemy, phased: true, spent: [] } : enemy);
  }
  storage.set(encounterKey(), JSON.stringify(enemies));
  storage.set(encounterKey() + ":at", String(Date.now()));
  // Kept with the table: everyone's view follows the save, once this phone's
  // change is laid over whatever the server did meanwhile (pushEncounter).
  if (!backend.encounterSave || !encounterCloud) {
    if (isHost && state?.combat) schedulePublish();
    return;
  }
  storage.set(encounterDirtyKey(), "1");
  const edit = ++encounterEdits;
  clearTimeout(encounterTimer);
  encounterTimer = setTimeout(() => {
    encounterTimer = null;
    encounterPush = encounterPush.then(pushEncounter)
      .then(() => {
        if (edit === encounterEdits) storage.remove(encounterDirtyKey());
        $("encounter-sync").textContent = "Saved with the table: open it on any device where you're signed in as the DM.";
      })
      .catch(error => {
        if (/could not find the function/i.test(error.message)) encounterCloud = false;
        $("encounter-sync").textContent = encounterCloud ? "Couldn't save to the table: " + error.message + " It will try again with your next change."
          : "Saved on this device only. Run supabase/migrations/0008_dnd_encounter.sql to keep it with the table.";
      })
      .finally(() => { if (isHost && state?.combat) publishCombat().catch(error => { $("enc-combat-status").textContent = error.message; }); });
  }, 500);
}
// The table's copy this phone last read or saved: what it changed since is
// worked out from it (mergeEncounter). Kept across a reload for a change that
// hadn't gone out yet.
let encounterBase = null;
let encounterPush = Promise.resolve(); // one save at a time
function encounterRead(list) {
  encounterBase = list;
  storage.set(encounterKey() + ":base", JSON.stringify(list));
}
// The server's autopilot changes the same enemies (a player's damage, a turn
// taken), so this phone's changes are laid over the table's copy as it is
// now, never saved whole over it.
async function pushEncounter() {
  const table = room;
  if (!encounterBase) encounterBase = readJson(encounterKey() + ":base", null);
  for (let tries = 0; tries < 5; tries++) {
    const sent = enemies;
    const cloud = await backend.encounterGet(table);
    const merged = mergeEncounter(encounterBase, sent, cloud?.enemies ?? null);
    if (await backend.encounterSwap(table, merged, cloud?.updated ?? null) === false) continue;
    if (room !== table) return;
    // Anything changed here while the save was out stays on top.
    const next = enemies === sent ? merged : mergeEncounter(sent, enemies, merged);
    const news = JSON.stringify(next) !== JSON.stringify(enemies);
    enemies = next;
    encounterRead(merged);
    storage.set(encounterKey(), JSON.stringify(enemies));
    if (news) drawEncounter();
    return;
  }
  throw new Error("The table was busy.");
}
// Back on the page: keep this device's copy, push it, or take the table's
// (pickEncounter in encounter.js).
async function loadCloudEncounter() {
  if (!backend.encounterGet || !isHost) return;
  try {
    const editsBefore = encounterEdits;
    const saved = await backend.encounterGet(room);
    // Changed (and maybe already saved) while this read was out: it's stale.
    if (encounterEdits !== editsBefore) return;
    const choice = pickEncounter({
      cloud: saved,
      local: enemies,
      dirty: storage.get(encounterDirtyKey()) !== null,
      pending: Boolean(encounterTimer),
      savedHere: storage.get(encounterKey() + ":at") !== null
    });
    if (choice !== "push" && saved && !encounterTimer) encounterRead(saved.enemies);
    if (choice === "cloud") {
      enemies = saved.enemies;
      storage.set(encounterKey(), JSON.stringify(enemies));
      storage.set(encounterKey() + ":at", String(Date.now()));
      // Not under the DM's fingers: a number being typed on a card stays.
      if ($("enemy-list").contains(document.activeElement) && document.activeElement.value) document.activeElement.addEventListener("blur", () => drawEncounter(), { once: true });
      else drawEncounter();
      if (state?.combat && !apServerDrives()) schedulePublish();
    } else if (choice === "push") {
      saveEncounter(); // this device has changes the table hasn't got yet
    }
    if (!storage.get(encounterDirtyKey())) $("encounter-sync").textContent = "Saved with the table: open it on any device where you're signed in as the DM.";
  } catch (error) {
    if (/could not find the function/i.test(error.message)) {
      encounterCloud = false;
      $("encounter-sync").textContent = "Saved on this device only. Run supabase/migrations/0008_dnd_encounter.sql to keep it with the table.";
    }
  }
}

// While the server runs the fight its hits and turns land in the table's copy:
// the tracker on this phone follows it (it used to stay as it was when the
// page opened, every enemy at full HP).
const FOLLOW_MS = 2500;
let followAt = 0, followTimer = null;
function followFight(previous, fresh) {
  if (!fresh.combat || !encounterLoaded || !encounterCloud || !backend.encounterGet) return;
  const newest = view => Math.max(0, ...(view?.actions ?? []).map(action => Number(action.id) || 0));
  const marks = view => (view?.actions ?? []).filter(action => /✓ DM applied/u.test(action.text)).length;
  if (newest(previous) === newest(fresh) && marks(previous) === marks(fresh) && JSON.stringify(previous.combat) === JSON.stringify(fresh.combat)) return;
  clearTimeout(followTimer);
  followTimer = setTimeout(() => {
    if (document.hidden || encounterTimer || storage.get(encounterDirtyKey()) !== null) return;
    followAt = Date.now();
    loadCloudEncounter();
  }, Math.max(400, followAt + FOLLOW_MS - Date.now()));
}

// The party's level, read from the roster ("… · Level 10 · …"): it sorts the
// stock enemies into Minions, Soldiers, Elites and Bosses for this party.
function partyLevel() {
  const levels = (state?.party ?? []).map(member => Number(String(member.role ?? "").match(/Level (\d+)/)?.[1])).filter(Number.isFinite);
  return levels.length ? Math.max(...levels) : 10;
}
function drawTemplateOptions() {
  const custom = savedTemplates();
  // Quick add: one list grouped by how tough each foe is for this party.
  const level = partyLevel();
  const groups = TIERS.map(tier => {
    const group = document.createElement("optgroup");
    group.label = tier + " for a level-" + level + " party";
    group.append(...enemyTemplates.map((template, index) => [template, index]).filter(([template]) => enemyTier(template, level) === tier)
      .map(([template, index]) => new Option(template.name + " · CR " + template.cr + " · AC " + template.ac, "srd:" + index)));
    return group;
  }).filter(group => group.children.length);
  const yours = document.createElement("optgroup");
  yours.label = "Your templates";
  yours.append(...custom.map((template, index) => new Option("★ " + template.name, "custom:" + index)));
  const quick = $("quick-template");
  const kept = quick.value;
  quick.replaceChildren(new Option("Pick an enemy…", ""), ...(custom.length ? [yours] : []), ...groups);
  quick.value = [...quick.options].some(option => option.value === kept) ? kept : "";
  if (isHost) drawPlanner(); // its fight picker lists the same enemies
  $("enemy-template").replaceChildren(
    new Option("Blank", ""),
    ...custom.map((template, index) => new Option("★ " + template.name + " (yours)", "custom:" + index)),
    ...enemyTemplates.map((template, index) => new Option(template.name + " · AC " + template.ac + " · HP " + template.hp, "srd:" + index))
  );
}
// A template attack's rider (the Assassin's poison) has no form field: it
// rides along with the attack's name while the form is filled from it.
let formRiders = {};
function fillEnemyForm(template) {
  const attacks = template?.attacks ?? [];
  formRiders = Object.fromEntries(attacks.filter(attack => attack[3]).map(attack => [attack[0], attack[3]]));
  $("enemy-name").value = template?.name ?? "";
  $("enemy-ac").value = template?.ac ?? 12;
  $("enemy-hp").value = template?.hp ?? "2d8+2";
  $("enemy-init").value = template?.init ?? 0;
  $("enemy-speed").value = template?.speed ?? 30;
  for (const n of [1, 2]) {
    const [name, hit, damage] = attacks[n - 1] ?? ["", "", ""];
    $("atk" + n + "-name").value = name;
    $("atk" + n + "-hit").value = hit === "" ? "" : hit;
    $("atk" + n + "-dmg").value = damage;
  }
  $("enemy-abilities").value = template?.abilities ?? "";
  $("enemy-saves").value = template?.saves ? formatSaves(template.saves) : "";
}
function enemyFormStats() {
  const typed = [1, 2].map(n => [$("atk" + n + "-name").value.trim(), Number($("atk" + n + "-hit").value) || 0, $("atk" + n + "-dmg").value.trim()]).filter(([name]) => name)
    .map(attack => formRiders[attack[0]] ? [...attack, formRiders[attack[0]]] : attack);
  return {
    name: $("enemy-name").value.trim() || "Enemy",
    ac: Number($("enemy-ac").value) || 10,
    hp: $("enemy-hp").value.trim() || "1",
    init: Number($("enemy-init").value) || 0,
    speed: Number($("enemy-speed").value) || 30,
    // Left the attack fields empty but wrote "Musket +6 (2d8+2)" in the notes: use that.
    attacks: typed.length ? typed : attacksFromNotes($("enemy-abilities").value),
    abilities: $("enemy-abilities").value.trim(),
    saves: parseSaves($("enemy-saves").value)
  };
}
// Enemies added mid-fight roll their own initiative, so they join the order
// without re-rolling the ones already fighting.
const joinFight = added => state?.combat ? rollInitiative(added) : added;
const templateFrom = value => {
  const [kind, index] = String(value).split(":");
  return kind === "srd" ? enemyTemplates[index] : kind === "custom" ? savedTemplates()[index] : null;
};
// ── Session planner (the DM's prep, on this phone only): NPCs to feature
// from the journal or typed in, fights saved as an enemy and a count that
// load into the encounter in one tap, and notes. No Claude call.
const PLAN_KEY = "dnd-session-plan";
let planNotesTimer = 0;
const readPlan = () => cleanPlan(readJson(PLAN_KEY, {}));
// Notes typed but not yet saved (the 400 ms wait) go along, so a tap on a
// chip or Remove never brings back the old notes (Codex review).
const savePlan = plan => { clearTimeout(planNotesTimer); storage.set(PLAN_KEY, JSON.stringify(cleanPlan({ ...plan, notes: $("plan-notes").value }))); drawPlanner(); };
function drawSeasonalStory() {
  const seed = seasonalStory();
  if (!isHost || boardMode || !seed) return;
  if ($("plan-season-title").textContent === seed.title) return;
  $("plan-season-summary").textContent = "Seasonal story seed · " + seed.theme;
  $("plan-season-title").textContent = seed.title;
  $("plan-season-beats").replaceChildren(...[
    ["Hook", seed.hook], ["Puzzle", seed.puzzle], ["Twist", seed.twist], ["Combat objective", seed.combat]
  ].map(([label, line]) => {
    const item = element("p", "fineprint", "");
    item.append(element("strong", "", label + ": "), document.createTextNode(line));
    return item;
  }));
}
$("plan-season").ontoggle = () => {
  if ($("plan-season").open) drawSeasonalStory();
};
$("plan-season-add").onclick = () => {
  if (!isHost || boardMode || $("planner").hidden) return;
  const notes = $("plan-notes");
  const next = withSeasonalStory(notes.value, seasonalStory());
  if (next === null) {
    $("plan-status").textContent = "Your planner notes are too full to add the seed. Nothing was changed.";
    return;
  }
  if (next === notes.value) {
    $("plan-status").textContent = "This seed is already in your notes.";
    return;
  }
  notes.value = next;
  savePlan(readPlan());
  $("plan-status").textContent = "Added to your planner notes. Nothing was posted or sent to AI.";
};
const planEnemy = fight => fight.custom ? savedTemplates().find(template => template.name === fight.enemy) : enemyTemplates.find(template => template.name === fight.enemy);
function drawPlanner() {
  if (!isHost || $("planner").hidden) return;
  const plan = readPlan();
  drawSeasonalStory();
  const known = (journal?.npcs ?? []).map(npc => npc.name);
  const names = [...new Set([...known, ...plan.npcs])];
  $("plan-npcs").replaceChildren(...names.map(name => {
    const on = plan.npcs.includes(name);
    const chip = element("button", "chip" + (on ? " is-on" : ""), (on ? "★ " : "") + name);
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(on));
    chip.onclick = () => savePlan({ ...readPlan(), npcs: on ? readPlan().npcs.filter(entry => entry !== name) : [...readPlan().npcs, name] });
    return chip;
  }));
  if (!names.length) $("plan-npcs").replaceChildren(element("p", "fineprint", "No NPCs in the journal yet. Add one below."));
  $("plan-fights").replaceChildren(...plan.fights.map((fight, index) => {
    const item = element("li", "plan-fight", "");
    const known = planEnemy(fight);
    item.append(element("span", "", fightLabel(fight) + (known ? "" : " (that enemy isn't on this phone)")));
    const load = element("button", "secondary", "Load into the encounter");
    load.type = "button";
    load.disabled = !known;
    load.onclick = () => {
      const added = joinFight(createEnemies(known, fight.count, undefined, enemies));
      enemies = [...enemies, ...added];
      saveEncounter();
      drawEncounter();
      $("plan-status").textContent = "Loaded " + fightLabel(fight) + " into the encounter (HP " + added.map(enemy => enemy.maxHp).join(", ") + ").";
      scrollToCard($("encounter"));
    };
    const drop = element("button", "quiet", "Remove");
    drop.type = "button";
    drop.onclick = () => savePlan({ ...readPlan(), fights: readPlan().fights.filter((_, at) => at !== index) });
    item.append(load, drop);
    return item;
  }));
  const pick = $("plan-fight-enemy");
  const kept = pick.value;
  pick.replaceChildren(...[...$("quick-template").children].map(node => node.cloneNode(true)));
  if ([...pick.options].some(option => option.value === kept)) pick.value = kept;
  if (document.activeElement !== $("plan-notes")) $("plan-notes").value = plan.notes;
  $("plan-to-ai").hidden = $("ai-dm").hidden || planEmpty(plan);
}
$("plan-npc-form").onsubmit = event => {
  event.preventDefault();
  const name = $("plan-npc-name").value.trim();
  if (!name) return;
  $("plan-npc-name").value = "";
  savePlan({ ...readPlan(), npcs: [...readPlan().npcs, name] });
};
$("plan-fight-form").onsubmit = event => {
  event.preventDefault();
  const template = templateFrom($("plan-fight-enemy").value);
  if (!template) { $("plan-status").textContent = "Pick an enemy for the fight."; $("plan-fight-enemy").focus(); return; }
  const fight = { title: $("plan-fight-title").value, enemy: template.name, custom: $("plan-fight-enemy").value.startsWith("custom:"), count: $("plan-fight-count").value };
  savePlan({ ...readPlan(), fights: [...readPlan().fights, fight] });
  $("plan-fight-title").value = "";
  $("plan-status").textContent = "Saved. Load it into the encounter when the fight starts.";
};
$("plan-notes").oninput = () => {
  clearTimeout(planNotesTimer);
  planNotesTimer = setTimeout(() => { storage.set(PLAN_KEY, JSON.stringify(cleanPlan({ ...readPlan(), notes: $("plan-notes").value }))); $("plan-to-ai").hidden = $("ai-dm").hidden || planEmpty(readPlan()); }, 400);
};
$("plan-to-ai").onclick = () => {
  const plan = cleanPlan({ ...readPlan(), notes: $("plan-notes").value });
  const next = withPlan($("ai-dm-notes").value, planBlock(plan, journal?.npcs));
  if (next === null) { $("plan-status").textContent = "The AI DM's notes are full. Trim them first: your notes there are never cut to fit the plan."; return; }
  $("ai-dm-notes").value = next;
  $("ai-dm-notes").dispatchEvent(new Event("input"));
  $("plan-status").textContent = "The AI DM will use this plan on its next turn. Players never see its notes." + (next.includes("…\n" + "── END OF PLAN ──") ? " It was cut short to fit." : "");
};

// One tap: the stock (or saved) stat block goes straight in, HP rolled for each.
$("quick-enemy").onsubmit = event => {
  event.preventDefault();
  const template = templateFrom($("quick-template").value);
  if (!template) { $("quick-status").textContent = "Pick an enemy first."; $("quick-template").focus(); return; }
  const added = joinFight(createEnemies(template, $("quick-count").value, undefined, enemies));
  enemies = [...enemies, ...added];
  saveEncounter();
  drawEncounter();
  $("quick-status").textContent = "Added " + added.length + " × " + template.name + " (HP " + added.map(enemy => enemy.maxHp).join(", ") + ")."
    + (state?.combat ? " Initiative " + added.map(enemy => enemy.initiative).join(", ") + ": they're in the turn order." : "");
};
$("enemy-template").onchange = () => {
  const [kind, index] = $("enemy-template").value.split(":");
  fillEnemyForm(kind === "srd" ? enemyTemplates[index] : kind === "custom" ? savedTemplates()[index] : null);
};
$("enemy-form").onsubmit = event => {
  event.preventDefault();
  const stats = enemyFormStats();
  if (!/^\d+$/.test(stats.hp) && !parseDice(stats.hp)) {
    $("enemy-status").textContent = "HP should be a number or dice like 2d8+2.";
    return;
  }
  const added = joinFight(createEnemies(stats, $("enemy-count").value, undefined, enemies));
  enemies = [...enemies, ...added];
  saveEncounter();
  drawEncounter();
  $("enemy-status").textContent = "Added " + added.length + " × " + stats.name + " (HP " + added.map(enemy => enemy.maxHp).join(", ") + ").";
};
$("enemy-save-template").onclick = () => {
  const stats = enemyFormStats();
  const custom = savedTemplates().filter(template => template.name !== stats.name);
  storage.set(TEMPLATE_KEY, JSON.stringify([stats, ...custom].slice(0, 30)));
  drawTemplateOptions();
  $("enemy-status").textContent = "Saved “" + stats.name + "” to your templates on this device.";
};
$("enc-init").onclick = () => {
  // Mid-fight this re-rolls every enemy and reshuffles the turn order.
  if (state?.combat && !confirmTap($("enc-init"), "Tap again to re-roll every enemy mid-fight")) return;
  enemies = rollInitiative(enemies);
  saveEncounter();
  drawEncounter();
};
$("enc-clear").onclick = () => {
  if (!confirmTap($("enc-clear"), "Tap again to remove every enemy")) return;
  enemies = [];
  saveEncounter();
  drawEncounter();
};

function enemyCard(enemy) {
  const card = document.createElement("article");
  const health = enemyStatus(enemy);
  card.className = "enemy is-" + health;
  card.dataset.enemy = String(enemy.id); // the AI DM's autopilot finds Run turn by it
  const head = document.createElement("div");
  head.className = "enemy-head";
  const name = document.createElement("strong");
  name.textContent = enemy.name;
  const tags = document.createElement("div");
  tags.className = "chips";
  for (const text of ["AC " + enemy.ac, (enemy.init >= 0 ? "Init +" : "Init ") + enemy.init + (enemy.initiative !== null ? " → " + enemy.initiative : ""), enemy.speed + " ft"]) {
    const chip = document.createElement("span");
    chip.textContent = text;
    tags.append(chip);
  }
  if (health !== "ok") {
    const chip = document.createElement("span");
    chip.className = "state";
    chip.textContent = health === "down" ? "DOWN" : "BLOODIED";
    tags.append(chip);
  }
  for (const condition of enemy.conditions ?? []) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "enemy-condition";
    chip.textContent = (conditionByName[condition]?.icon ?? "") + " " + condition + " ✕";
    chip.setAttribute("aria-label", "Remove " + condition + " on " + enemy.name);
    chip.onclick = () => {
      enemies = enemies.map(other => other.id === enemy.id ? { ...other, conditions: (other.conditions ?? []).filter(c => c !== condition) } : other);
      saveEncounter();
      drawEncounter();
    };
    tags.append(chip);
  }
  head.append(name, tags);

  const bar = document.createElement("div");
  bar.className = "hp-bar";
  const fill = document.createElement("i");
  fill.style.width = Math.round((enemy.hp / enemy.maxHp) * 100) + "%";
  bar.append(fill);
  const hpText = document.createElement("p");
  hpText.className = "hp-text";
  hpText.textContent = "HP " + enemy.hp + " / " + enemy.maxHp;

  const adjust = document.createElement("div");
  adjust.className = "action-row hp-adjust";
  const amount = document.createElement("input");
  amount.type = "number";
  amount.min = "0";
  amount.inputMode = "numeric";
  amount.placeholder = "Amount";
  amount.setAttribute("aria-label", "HP amount for " + enemy.name);
  const update = sign => {
    const value = Math.abs(Number(amount.value) || 0);
    if (!value) return amount.focus();
    enemies = enemies.map(other => other.id === enemy.id ? applyHp(other, sign * value) : other);
    saveEncounter();
    drawEncounter();
  };
  const hurt = document.createElement("button");
  hurt.type = "button";
  hurt.className = "danger-soft";
  hurt.textContent = "Damage";
  hurt.onclick = () => update(-1);
  const heal = document.createElement("button");
  heal.type = "button";
  heal.className = "ghost";
  heal.textContent = "Heal";
  heal.onclick = () => update(1);
  adjust.append(amount, hurt, heal);

  const result = document.createElement("p");
  result.className = "enemy-roll";
  result.hidden = true;
  const attacks = document.createElement("div");
  attacks.className = "attack-buttons";
  // Who this enemy is attacking: the roll is checked against their AC.
  if (enemy.attacks.length && state?.party) {
    const target = document.createElement("select");
    target.className = "enemy-target";
    target.setAttribute("aria-label", enemy.name + " attacks");
    target.append(new Option("🎯 Target…", ""), ...state.party.map(({ name }, index) => {
      const ac = attackAc(index);
      return new Option(name.replace(/^The /, "") + (ac ? " · AC " + ac.text : ""), String(index));
    }));
    target.value = enemyTargets.get(enemy.id) ?? "";
    target.onchange = () => {
      enemyTargets.set(enemy.id, target.value);
      // The same enemy can be on screen twice (DM tab and the Combat tab's
      // turn card): both show the target its attacks will use.
      for (const other of document.querySelectorAll("select.enemy-target")) {
        if (other !== target && other.getAttribute("aria-label") === target.getAttribute("aria-label")) other.value = target.value;
      }
    };
    attacks.append(target);
  }
  const rollers = new Map(); // attack → its one-swing roller, for Run turn
  for (const attackEntry of enemy.attacks) {
    const [label, hit, damage, rider] = attackEntry;
    // "Longsword (×2)" is a multiattack: one tap rolls every swing.
    const times = swingCount(label);
    const name = label.replace(/\s*\([×x]\d\)/i, "");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ghost";
    button.textContent = isSaveSpell(attackEntry)
      ? "✨ " + name + " · " + rider.save + " save DC " + rider.dc + (rider.damage ? " · " + rider.damage + (rider.type ? " " + rider.type : "") : "")
      : (times > 1 ? times + " × " + name : label) + " " + (hit >= 0 ? "+" : "") + hit + (damage ? " · " + damage : "") + (rider?.damage ? " +" + rider.damage + " " + (rider.type ?? "") : "");
    if (times > 1) button.setAttribute("aria-label", "Roll all " + times + " " + name + " attacks");
    const recharge = rechargeOf(attackEntry);
    const attackIndex = enemy.attacks.indexOf(attackEntry);
    if (recharge) button.textContent += " · recharge " + (recharge < 6 ? recharge + "–6" : "6") + ((enemy.spent ?? []).includes(attackIndex) ? " (used)" : "");
    // auto (Run turn): a clear hit on someone not raging is applied at once,
    // and the outcome goes into the turn's summary line.
    // turn: shared by the swings of one turn or one multiattack tap, so one
    // reaction ask covers them (a reaction is once a round).
    const rollOne = (swing, auto = null, turn = auto ?? {}) => {
      const label = times > 1 ? name + " " + swing + " of " + times : name;
      // A spell with a saving throw: no attack roll; the target saves against
      // its rider (the damage, half on a success, or its effect).
      if (isSaveSpell(attackEntry)) {
        const spell = element("span", "", "✨ " + label + ": " + rider.save + " save, DC " + rider.dc + (rider.damage ? " · " + rider.damage + (rider.type ? " " + rider.type : "") : ""));
        const parts = [spell];
        const choice = enemyTargets.get(enemy.id);
        if (choice !== undefined && choice !== "") {
          const index = Number(choice);
          parts.push(riderRow(rider, false, index, partyName(index).replace(/^The /, ""), enemy.name + "'s " + name, { done: false, id: rulingId() }));
          if (auto) {
            auto.open = true; // the save is the target's to roll and the DM's to rule
            auto.rolls.push(rider.save + " save, DC " + rider.dc);
          }
        }
        return parts;
      }
      const choice = enemyTargets.get(enemy.id);
      const aimed = choice !== undefined && choice !== "" ? Number(choice) : null;
      // Conditions on either side (5e): advantage or disadvantage, and a hit
      // from within 5 ft on someone paralyzed or down is a critical hit.
      const edge = aimed === null ? { mode: "normal", why: [], autoCrit: false } : enemyAttackMode({
        attacker: enemy.conditions ?? [],
        target: storyConditions(state.actions ?? [], partyName(aimed), Object.keys(conditionByName)),
        melee: enemyInMelee(enemy, aimed),
        targetDown: (hpRecord(aimed)?.hp ?? 1) <= 0,
        // The dark and the weather: who sees whom from where they stand.
        ...(state?.combat && !mapMissing ? sightEdge({ tokens: mapTokens, terrain: mapTerrain }, "en:" + enemy.id, "pc:" + partyName(aimed), state.party[aimed]?.moves) : {})
      });
      const rolled = roll("d20" + (hit >= 0 ? "+" : "") + hit, { mode: edge.mode });
      const autoCrit = edge.autoCrit && !rolled.critical && attackOutcome(rolled, aimed === null ? null : attackAc(aimed, enemy)) === "hit";
      const toHit = autoCrit ? { ...rolled, critical: true } : rolled;
      const harm = damage ? roll(damage) : null;
      const critDamage = harm && toHit.critical ? roll(critExpression(damage)) : null;
      const shown = critDamage ?? harm;
      const line = document.createElement("span");
      line.textContent = label + ": " + toHit.total + " to hit" + (toHit.mode !== "normal" ? " with " + toHit.mode : "")
        + (autoCrit ? " (a hit up close on someone helpless: CRIT)" : toHit.critical ? " (CRIT)" : toHit.fumble ? " (nat 1)" : "")
        + " [" + toHit.breakdown + "]" + (shown ? " · " + shown.total + " damage [" + shown.breakdown + "]" : "");
      const parts = [line];
      if (edge.why.length) parts.push(element("p", "fineprint", edge.why.join("; ")));
      if (choice !== undefined && choice !== "") {
        const index = Number(choice);
        const who = partyName(index).replace(/^The /, "");
        const ac = attackAc(index, enemy);
        const outcome = attackOutcome(toHit, ac);
        const verdict = document.createElement("strong");
        verdict.className = "verdict is-" + outcome;
        verdict.textContent = outcome === "crit" ? "CRITICAL HIT on " + who + "!"
          : outcome === "hit" ? "HIT " + who + " (AC " + ac.text + ")"
          : outcome === "miss" ? "MISS " + who + (ac ? " (AC " + ac.text + ")" : "")
          : outcome === "unsure" ? toHit.total + " vs " + who + "'s unconfirmed AC " + ac.text + ": it hits if their AC is " + toHit.total + " or less. You decide."
          : who + "'s AC isn't set — the DM decides.";
        parts.push(verdict);
        if (shown && (outcome === "hit" || outcome === "crit" || outcome === "unknown" || outcome === "unsure")) {
          const row = document.createElement("div");
          row.className = "apply-row";
          const status = document.createElement("span");
          status.className = "fineprint";
          const landed = { done: false, id: rulingId() }; // weapon damage and its rider are one hit
          // A reaction on the target's sheet that could change this hit
          // (Shield, Uncanny Dodge): their phone is asked, and the hit waits.
          // One reaction a round: the first hit it could change is asked
          // about; later swings of the same turn join that ask only if it's
          // Shield (its +5 AC lasts the turn) and Shield would stop them too.
          const asked = turn.reacted?.index === index ? turn.reacted : null;
          const hit = { total: toHit.total, critical: toHit.critical, ac: ac?.low, melee: zoneOf(enemy) === "Melee" && meleeAttack(name) };
          const reaction = !(outcome === "hit" || outcome === "crit") ? null
            : asked ? (asked.name === "Shield" && hitReaction(state.party?.[index]?.moves, hit)?.name === "Shield" ? { name: "Shield", effect: "miss" } : null)
            : reactionSpentHere(index) ? null // used this round (here or by the server): back at their turn
            : shielded(index) ? (hitReaction(state.party?.[index]?.moves, hit)?.name === "Uncanny Dodge" ? { name: "Uncanny Dodge", effect: "half" } : null)
            : hitReaction(state.party?.[index]?.moves, hit);
          const askId = reaction ? asked?.id ?? rulingId().slice(-6) : null;
          if (reaction && !asked) turn.reacted = { index, name: reaction.name, id: askId };
          const reactionAmount = reaction?.effect === "half" ? Math.floor(shown.total / 2) : 0;
          const ruling = { id: rulingId(), hit: landed.id, index, who, source: enemy.name + "'s " + name, crit: outcome === "crit", ...(readRes(index).raging && rageResists(name) ? { raging: true } : {}),
            text: enemy.name + "'s " + name + " → " + verdict.textContent + " · " + shown.total + " damage" + (readRes(index).raging ? " (" + who + " is raging: weapon damage is halved)" : "")
              + (reaction ? " · ⚡ " + who + " may use " + reaction.name + " (asked on their phone)" : ""),
            options: [{ label: "Apply " + shown.total, amount: shown.total, note: "" }, { label: "Half (" + Math.floor(shown.total / 2) + ")", amount: Math.floor(shown.total / 2), note: " (halved)" },
              ...(reaction ? [{ label: "⚡ " + reaction.name + (reaction.effect === "miss" ? ": misses" : reaction.effect === "chance" ? ": negated" : ": " + reactionAmount), amount: reactionAmount, note: " (" + reaction.name + ")", reaction: reaction.name }] : [])],
            ...(reaction ? { reaction: reaction.name, ask: askId } : {}) };
          const apply = (amount, chosen) => {
            settleRuling(ruling.id);
            for (const button of row.querySelectorAll("button")) button.disabled = true;
            chosen?.classList.add("is-chosen"); // which one was used stays visible
            status.textContent = "Applied " + amount + " to " + who + ".";
            addNarration(enemy.name + "'s " + name + " hits " + who + " for " + amount + " damage" + (outcome === "crit" ? " (a critical hit)" : "") + ".");
            const sameHit = landed.done || hitLanded(landed.id); // the rider of this hit went in first
            landed.done = true;
            landHit(landed.id);
            adjustHp(index, -amount, status, { sameHit, crit: outcome === "crit", hit: landed.id });
          };
          const full = document.createElement("button");
          full.type = "button";
          full.className = "danger-soft";
          full.textContent = "Apply " + shown.total + " to " + who;
          full.onclick = () => apply(shown.total, full);
          // Raging: resistance to bludgeoning, piercing and slashing. The
          // app doesn't know the damage type, so it says so and lets the DM pick.
          if (readRes(index).raging) {
            const rage = document.createElement("p");
            rage.className = "fineprint rage-hint";
            rage.textContent = "😤 " + who + " is raging: weapon damage (bludgeoning, piercing, slashing) is halved. Use Half unless it's another type.";
            parts.push(rage);
          }
          const half = document.createElement("button");
          half.type = "button";
          half.className = "quiet";
          half.textContent = "Half (" + Math.floor(shown.total / 2) + ")";
          half.title = "Resistance";
          half.onclick = () => apply(Math.floor(shown.total / 2), half);
          const riderBox = rider ? riderRow(rider, toHit.critical, index, who, enemy.name + "'s " + name, landed) : null;
          let react = null;
          if (reaction) {
            react = element("button", "ghost", "⚡ " + reaction.name + (reaction.effect === "miss" ? ": misses" : reaction.effect === "chance" ? ": negated" : " (" + reactionAmount + ")"));
            react.type = "button";
            react.onclick = () => {
              // Uncanny Dodge halves the whole hit: its extra damage too.
              if (reaction.effect === "half") { markReacted(index); dodgeHit(landed.id); apply(reactionAmount, react); return; }
              // Shield: the hit becomes a miss, so nothing it carried lands,
              // and +5 AC holds until the start of their next turn. A Counter
              // negates this one hit the same way, with no AC after it.
              const countered = reaction.name === "Counter";
              if (countered) markReacted(index); else recordShield(index);
              settleRuling(ruling.id);
              for (const other of openRulings().filter(entry => entry.hit === landed.id)) settleRuling(other.id);
              for (const button of [...row.querySelectorAll("button"), ...(riderBox?.querySelectorAll("button") ?? [])]) button.disabled = true;
              react.classList.add("is-chosen");
              status.textContent = countered ? who + " counters: the hit is negated." : who + " casts Shield: the hit misses.";
              addNarration(countered ? who + " counters, and " + enemy.name + "'s " + name + " is turned aside." : who + " throws up a Shield, and " + enemy.name + "'s " + name + " glances off.");
            };
            if (!asked) tellTable(index, reactionAskText(enemy.name + "'s " + name, toHit.total, ac?.text ?? "?", reaction, askId));
            // Kept with the table too: if the server takes over before the
            // answer comes, it settles this hit (and what it carried) once.
            const held = { amount: readRes(index).raging && rageResists(name) ? Math.floor(shown.total / 2) : shown.total, crit: outcome === "crit", source: enemy.name + "'s " + name };
            const carried = openRulings().filter(entry => entry.hit === landed.id && entry.id !== ruling.id);
            const heldSaves = carried.filter(entry => entry.save).map(entry => ({ save: entry.save, source: entry.source, failed: Number(entry.options?.[0]?.amount) || 0,
              saved: Number(entry.options?.[1]?.amount) || 0, type: "", condition: entry.options?.[0]?.condition ?? null }));
            const heldHits = [held, ...carried.filter(entry => !entry.save && Number(entry.options?.[0]?.amount) > 0).map(entry => ({ amount: Number(entry.options[0].amount), crit: false, source: entry.source }))];
            if (!asked) usedSave(kept => usedAsk(kept, { id: askId, name: reaction.name, index, hits: heldHits, saves: heldSaves, at: Date.now() + apSkew,
              round: state.combat.round, turn: state.combat.turn, by: "screen" }));
            else usedSave(kept => ({ ...kept, reactions: kept.reactions.map(entry => entry.id === askId ? { ...entry, hits: [...entry.hits, ...heldHits], saves: [...entry.saves, ...heldSaves] } : entry) }));
          }
          row.append(...[full, half, react].filter(Boolean), status);
          parts.push(row);
          addRuling(ruling, option => [full, half, react][option]?.click());
          if (riderBox) parts.push(riderBox);
          if (auto && reaction) auto.open = true; // the target's reaction is theirs to choose
          else if (auto && (outcome === "hit" || outcome === "crit") && !readRes(index).raging) {
            apply(shown.total, full);
            auto.damage += shown.total;
            if (riderBox?.applyNow) auto.damage += riderBox.applyNow(); // its extra damage, no save: same hit
          } else if (auto) auto.open = true; // left for the DM: raging, or an AC it can't check
          // A rider still waiting (a save to roll, or its damage held with the hit) is the DM's.
          if (auto && rider && openRulings().some(entry => entry.hit === landed.id)) auto.open = true;
        }
        if (auto) auto.rolls.push(toHit.total + (outcome === "crit" ? " (crit)" : outcome === "hit" ? " hits" : outcome === "miss" ? " misses" : " (DM's call)"));
      }
      return parts;
    };
    rollers.set(attackEntry, rollOne);
    button.onclick = () => {
      const parts = [];
      if (recharge) markSpent(enemy.id, attackIndex);
      if (rider && enemyTargets.get(enemy.id) == null || rider && enemyTargets.get(enemy.id) === "") {
        const note = document.createElement("p");
        note.className = "fineprint";
        note.textContent = "Each hit also: " + riderText(rider) + ". Pick a target to roll it with the hit.";
        parts.push(note);
      }
      const turn = {};
      for (let swing = 1; swing <= times; swing++) {
        const one = document.createElement("div");
        one.className = "enemy-swing";
        one.append(...rollOne(swing, null, turn));
        parts.push(one);
      }
      result.replaceChildren(...parts);
      result.hidden = false;
    };
    attacks.append(button);
  }
  // Run turn: the whole routine (a dragon's claws and bite, two rakes) at the
  // picked target in one tap. Clear hits land at once; anything that needs a
  // ruling (rage, an unsure AC, a rider's save) keeps its buttons. One line
  // goes to the table with how it went.
  if (enemy.attacks.length && state?.party) {
    const run = document.createElement("button");
    run.type = "button";
    run.className = "cta enemy-run";
    const routine = enemyRoutine(enemy);
    const turnText = picks => picks.map(([[label], times]) => (times > 1 ? times + " × " : "") + label.replace(/\s*\([×x]\d\)/i, "")).join(" + ");
    // A recharge move that's ready is the turn (a dragon breathes when it
    // can); one that's used rolls to come back as the turn starts.
    const readyMove = enemy.attacks.find((attack, index) => rechargeOf(attack) && !(enemy.spent ?? []).includes(index));
    const recharging = enemy.attacks.filter((attack, index) => rechargeOf(attack) && (enemy.spent ?? []).includes(index));
    run.textContent = "⚔️ Run turn: " + (readyMove ? readyMove[0] : turnText(routine) + (recharging.length ? " (" + recharging.map(attack => attack[0]).join(", ") + " recharging)" : ""));
    run.onclick = () => {
      const choice = enemyTargets.get(enemy.id);
      if (choice === undefined || choice === "") {
        result.replaceChildren(Object.assign(document.createElement("strong"), { className: "verdict", textContent: "Pick a target first (🎯 Target…)." }));
        result.hidden = false;
        return;
      }
      // Once a round, on its own turn: a second tap (or a screen that's
      // behind) would roll the whole routine again. The DM can overrule.
      const latest = enemies.find(other => other.id === enemy.id) ?? enemy;
      const blocked = !state?.combat ? "" : enemyTurnCheck(latest, state.combat, combatOrder(state.combat, state.party ?? []))
        || (aiDmAuto() && apServerDrives() ? "The AI DM takes " + enemy.name + "'s turn in a few seconds." : "");
      if (blocked && !confirmTap(run, "Tap again: run it anyway")) {
        result.replaceChildren(Object.assign(document.createElement("strong"), { className: "verdict", textContent: blocked }));
        result.hidden = false;
        return;
      }
      const index = Number(choice);
      const who = partyName(index).replace(/^The /, "");
      // Morale first: a badly hurt enemy may lose its nerve and run
      // (Disengage: no opportunity attacks); one already running that starts
      // on the map's edge escapes the fight.
      const flee = state?.combat ? enemyFlee(mapMissing ? {} : { tokens: visibleTokens(), terrain: mapTerrain }, state, enemies, latest) : null;
      let moraleNote = "";
      if (flee && flee.kind !== "hold") {
        const round = Number(state.combat.round) || 1;
        const own = state.combat.turn === "en:" + enemy.id;
        const next = flee.kind === "escape" && own ? nextTurn(liveOrder(), state.combat.turn, round, 1) : null; // its place, before it leaves
        enemies = enemies.map(other => other.id === enemy.id ? { ...flee.enemy, ran: round } : other);
        if (flee.step) moveToken("en:" + enemy.id, flee.step.to, { disengage: true });
        if (flee.kind === "escape" && mapTokens["en:" + enemy.id]) moveToken("en:" + enemy.id, null, { disengage: true });
        saveEncounter();
        drawEncounter();
        backend.postScene?.(room, flee.line).then(() => sync()).catch(() => {});
        if (next) publishCombat({ turn: next.turn, round: next.round }).catch(error => { $("combat-status").textContent = error.message; });
        result.replaceChildren(element("strong", "verdict", flee.line));
        result.hidden = false;
        return;
      }
      if (flee) {
        enemies = enemies.map(other => other.id === enemy.id ? flee.enemy : other);
        moraleNote = " · " + flee.note;
      }
      // The living map: the enemy steps toward its target first (around
      // walls, through difficult terrain at double cost), and its zone follows.
      const step = state?.combat && !mapMissing ? enemyMove({ tokens: visibleTokens(), terrain: mapTerrain }, state, enemies, latest, index) : null;
      if (step) moveToken(step.key, step.to);
      // From where it ends up it has to stand beside a melee target, or see a
      // ranged one past the walls; otherwise no roll this turn (the DM can
      // move it by hand and tap again to overrule).
      const ranged = strikesFromAfar(latest);
      const sees = seesFrom({ tokens: mapTokens, terrain: mapTerrain }, "en:" + enemy.id, mapTokens["en:" + enemy.id], "pc:" + partyName(index));
      if (state?.combat && !mapMissing && !strikeFrom(mapTokens["en:" + enemy.id], mapTokens["pc:" + partyName(index)], mapTerrain.walls ?? [], ranged, sees)) {
        setTurnTaken(enemy.id, latest.spent ?? [], Number(state.combat.round) || 1);
        const line = noStrikeLine(latest, who, ranged, sees) + moraleNote + (step ? " · " + step.note : "") + ".";
        tellTable(index, line);
        result.replaceChildren(element("strong", "verdict", line));
        result.hidden = false;
        return;
      }
      // Cover from walls, from where it ends up (its swings use the same).
      const covered = state?.combat && !mapMissing ? coverWord(coverOn({ tokens: mapTokens, terrain: mapTerrain }, "en:" + enemy.id, "pc:" + partyName(index))) : "";
      const auto = { rolls: [], damage: 0, open: false };
      const parts = [];
      const plan = planTurn(latest);
      if (state?.combat) setTurnTaken(enemy.id, plan.spent, Number(state.combat.round) || 1);
      else setSpent(enemy.id, plan.spent);
      const rechargeNote = plan.rolls.map(entry => "🎲 " + entry.name + " recharge: " + entry.die + (entry.back ? ", it's back!" : ", not yet")).join("; ");
      if (rechargeNote) parts.push(element("p", "fineprint", rechargeNote));
      for (const [entry, times] of plan.picks) {
        for (let swing = 1; swing <= times; swing++) {
          const one = document.createElement("div");
          one.className = "enemy-swing";
          one.append(...rollers.get(entry)(swing, auto));
          parts.push(one);
        }
      }
      result.replaceChildren(...parts);
      result.hidden = false;
      const names = plan.picks.map(([[label]]) => label.replace(/\s*\([×x]\d\)/i, "")).join(" and ");
      tellTable(index, "⚔️ " + enemy.name + (plan.used !== null ? " unleashes " + names + " on " + who : " attacks " + who + " (" + names + ")") + ": " + auto.rolls.join(", ")
        + (auto.damage ? " · " + auto.damage + " damage" : "") + (auto.open ? " · the DM is deciding the rest" : "") + (rechargeNote ? " (" + rechargeNote + ")" : "") + moraleNote + (step ? " · " + step.note : "") + (covered ? " · " + who + " has " + covered : ""));
      if (plan.rolls.length || plan.used !== null) run.textContent = "⚔️ Run turn: " + turnText(enemyRoutine(enemy)) + " (next turn rolls to recharge)";
    };
    const picker = attacks.querySelector("select.enemy-target");
    attacks.insertBefore(run, picker ? picker.nextSibling : attacks.firstChild);
    // A boss's legendary actions: one swing of its first attack at the end of
    // another creature's turn, so many per round.
    if (Number(enemy.legendary) > 0 && state?.combat) {
      const stampNow = () => legendaryStamp(combatOrder(state.combat, state.party ?? []), state.combat.turn, state.combat.round, "en:" + enemy.id);
      const left = legendaryLeft(enemy, legendaryRecord(enemy.id), stampNow());
      const legend = element("button", "ghost enemy-legendary", "👑 Legendary action (" + left + " of " + enemy.legendary + " left until its turn)");
      legend.type = "button";
      legend.disabled = !left;
      legend.onclick = () => {
        const choice = enemyTargets.get(enemy.id);
        if (choice === undefined || choice === "") {
          result.replaceChildren(Object.assign(document.createElement("strong"), { className: "verdict", textContent: "Pick a target first (🎯 Target…)." }));
          result.hidden = false;
          return;
        }
        const round = stampNow();
        if (!legendaryLeft(enemy, legendaryRecord(enemy.id), round)) return;
        const used = legendaryRecord(enemy.id);
        const spent = { round, count: (used?.round === round ? used.count : 0) + 1 };
        legendaryUsed.set(enemy.id, spent);
        storage.set(LEGENDARY_KEY(), JSON.stringify([...legendaryUsed]));
        usedSave(shared => ({ ...shared, legendary: { ...shared.legendary, [enemy.id]: spent } }));
        const index = Number(choice);
        const [entry] = routine[0];
        const auto = { rolls: [], damage: 0, open: false };
        const one = element("div", "enemy-swing");
        one.append(...rollers.get(entry)(1, auto));
        result.replaceChildren(one);
        result.hidden = false;
        tellTable(index, "👑 " + enemy.name + " takes a legendary action: " + entry[0].replace(/\s*\([×x]\d\)/i, "") + " at " + partyName(index).replace(/^The /, "") + ": " + auto.rolls.join(", ")
          + (auto.damage ? " · " + auto.damage + " damage" : "") + (auto.open ? " · the DM is deciding the rest" : ""));
        // Updated in place: a redraw would take the hit's buttons off the card.
        const leftNow = legendaryLeft(enemy, legendaryRecord(enemy.id), round);
        legend.textContent = "👑 Legendary action (" + leftNow + " of " + enemy.legendary + " left until its turn)";
        legend.disabled = !leftNow;
      };
      attacks.insertBefore(legend, run.nextSibling);
    }
  }
  // A boss's lair: one effect a round, at initiative 20 (they take turns).
  if (enemy.lair?.length && state?.combat) {
    const round = state.combat.round;
    const effect = lairAction(enemy, round);
    const [label, , , rider] = effect;
    const lair = element("button", "ghost enemy-lair", "🏰 Lair action: " + label + " (" + rider.save + " save DC " + rider.dc + (rider.damage ? ", " + rider.damage + (rider.type ? " " + rider.type : "") : "") + ")");
    lair.type = "button";
    lair.disabled = enemy.hp <= 0 || lairRecord(enemy.id) === round;
    if (lairRecord(enemy.id) === round) lair.textContent = "🏰 The lair has acted this round";
    lair.onclick = () => {
      const choice = enemyTargets.get(enemy.id);
      if (choice === undefined || choice === "") {
        result.replaceChildren(Object.assign(document.createElement("strong"), { className: "verdict", textContent: "Pick a target first (🎯 Target…)." }));
        result.hidden = false;
        return;
      }
      if (lairRecord(enemy.id) === state.combat.round) return;
      const lairRound = state.combat.round;
      lairUsed.set(enemy.id, lairRound);
      storage.set(LAIR_KEY(), JSON.stringify([...lairUsed]));
      usedSave(shared => ({ ...shared, lair: { ...shared.lair, [enemy.id]: lairRound } }));
      const index = Number(choice);
      const who = partyName(index).replace(/^The /, "");
      const one = element("div", "enemy-swing");
      one.append(element("span", "", "🏰 " + label + ": " + rider.save + " save, DC " + rider.dc), riderRow(rider, false, index, who, enemy.name + "'s lair (" + label + ")", { done: false, id: rulingId() }));
      result.replaceChildren(one);
      result.hidden = false;
      tellTable(index, "🏰 " + enemy.name + "'s lair acts (initiative 20): " + label + " at " + who + ": " + rider.save + " save, DC " + rider.dc
        + (rider.damage ? " · " + rider.damage + (rider.type ? " " + rider.type : "") : "") + (rider.effect ? " · " + rider.effect : ""));
      // Updated in place: a redraw would take the save's buttons off the card.
      lair.disabled = true;
      lair.textContent = "🏰 The lair has acted this round";
    };
    attacks.append(lair);
  }

  const addCondition = document.createElement("select");
  addCondition.className = "enemy-condition-select";
  addCondition.setAttribute("aria-label", "Add a condition to " + enemy.name);
  addCondition.append(new Option("+ Condition", ""), ...conditions.filter(({ name }) => !(enemy.conditions ?? []).includes(name)).map(({ name, icon }) => new Option(icon + " " + name, name)));
  addCondition.onchange = () => {
    if (!addCondition.value) return;
    enemies = enemies.map(other => other.id === enemy.id ? { ...other, conditions: [...(other.conditions ?? []), addCondition.value] } : other);
    saveEncounter();
    drawEncounter();
  };
  attacks.append(addCondition);
  // Where it stands: Melee, Near or Far. Pulling back out of melee in a fight
  // tells the table, and players with a reaction get an opportunity attack.
  const position = document.createElement("select");
  position.className = "enemy-condition-select";
  position.setAttribute("aria-label", "Where " + enemy.name + " is");
  position.append(...ZONES.map(zone => new Option("📍 " + zone, zone)));
  position.value = zoneOf(enemy);
  position.onchange = () => {
    const from = zoneOf(enemy);
    enemies = enemies.map(other => other.id === enemy.id ? { ...other, conditions: withZone(other.conditions, position.value) } : other);
    saveEncounter();
    drawEncounter();
    if (from === "Melee" && position.value !== "Melee" && state?.combat && enemy.hp > 0) backend.postScene(room, OPPORTUNITY(enemy.name)).then(() => sync()).catch(() => {});
  };
  attacks.append(position);
  card.append(head, bar, hpText, adjust, attacks, result);
  for (const condition of enemy.conditions ?? []) {
    if (/^📍 /u.test(condition)) continue;
    const note = document.createElement("p");
    note.className = "fineprint";
    note.textContent = condition + ": " + (conditionByName[condition]?.text ?? "");
    card.append(note);
  }
  {
    const more = document.createElement("details");
    more.className = "fold";
    const summary = document.createElement("summary");
    summary.textContent = enemy.abilities ? "Abilities, notes, and saves" : "Saving throws";
    const savesLine = document.createElement("p");
    savesLine.className = "fineprint";
    savesLine.textContent = "Saves: " + formatSaves(enemy.saves);
    more.append(summary, ...(enemy.abilities ? [Object.assign(document.createElement("p"), { textContent: enemy.abilities })] : []), savesLine);
    card.append(more);
  }
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "quiet";
  remove.textContent = "Remove";
  remove.onclick = () => { enemies = enemies.filter(other => other.id !== enemy.id); saveEncounter(); drawEncounter(); };
  card.append(remove);
  return card;
}

// How hard the fight is for this party (5e encounter math), under Quick add.
// An enemy saved before CRs were kept falls back to its stock stat block.
function drawDifficulty() {
  const line = $("enc-difficulty");
  const levels = (state?.party ?? []).map((member, index) => isSittingOut(state.combat, index) ? null : roleLevel(member.role) ?? partyLevel()).filter(Boolean);
  const rated = enemies.map(enemy => ({ hp: enemy.hp, cr: enemy.cr ?? enemyTemplates.find(template => template.name === String(enemy.name).replace(/\s+\d+$/, ""))?.cr }));
  const result = encounterDifficulty(rated, levels);
  line.hidden = !result;
  if (!result) return;
  const plain = number => number.toLocaleString("en-US");
  const html = [element("span", "", "⚖️ "), element("b", "is-" + result.rating.toLowerCase(), result.rating),
    element("span", "", " for " + levels.length + " character" + (levels.length === 1 ? "" : "s") + ": " + plain(result.adjusted) + " adjusted XP (" + plain(result.xp) + " XP)"
      + " · Easy " + plain(result.thresholds[0]) + ", Medium " + plain(result.thresholds[1]) + ", Hard " + plain(result.thresholds[2]) + ", Deadly " + plain(result.thresholds[3])
      + (result.unrated ? " · " + result.unrated + " without a CR not counted" : ""))];
  renderInto(line, html);
}
function drawEncounter() {
  if (!encounterLoaded) {
    enemies = readJson(encounterKey(), []);
    encounterLoaded = true;
    drawTemplateOptions();
    loadCloudEncounter();
  }
  const total = enemies.length;
  const up = standing(enemies);
  $("encounter-count").textContent = total ? up + " of " + total + " standing" : "No enemies yet";
  $("encounter-controls").hidden = !total;
  $("enemy-builder").open = !total || $("enemy-builder").open;
  renderInto($("enemy-list"), enemies.map(enemyCard));
  drawCombat();
}

// ── DMs who can start tables (hosted, migration 0010) ──
async function drawDmList() {
  if (!isHost || !backend.hostList) { $("dm-list").hidden = true; return; }
  try {
    const hosts = await backend.hostList();
    $("dm-list").hidden = false;
    $("dm-emails").replaceChildren(...hosts.map(({ email, you }) => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = email + (you ? " (you)" : "");
      item.append(name);
      if (!you && hosts.length > 1) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "quiet";
        remove.textContent = "Remove";
        remove.onclick = async () => {
          if (!window.confirm("Stop " + email + " from starting tables?")) return;
          try { await backend.removeHost(email); drawDmList(); } catch (error) { $("dm-status").textContent = error.message; }
        };
        item.append(remove);
      }
      return item;
    }));
  } catch {
    $("dm-list").hidden = true; // not run yet (0010) or not a listed DM
  }
}
$("dm-add").onsubmit = async event => {
  event.preventDefault();
  const email = $("dm-add-email").value.trim();
  if (!email) return;
  try {
    await backend.addHost(email);
    $("dm-add-email").value = "";
    $("dm-status").textContent = email + " can now start tables.";
    drawDmList();
  } catch (error) {
    $("dm-status").textContent = error.message;
  }
};

function setHost(value) {
  isHost = value;
  $("table").classList.toggle("player-room", !isHost);
  for (const id of ["host", "party-editor", "close-wrap"]) $(id).hidden = !isHost;
  drawCharacterMaker();
  drawAlerts();
  drawChapter();
  drawTonight();
  $("stats").hidden = !isHost || boardMode;
  if (state) renderStory();
  $("history-editor").hidden = !isHost || !backend.saveHistory;
  $("tab-dm").hidden = !isHost;
  $("encounter").hidden = !isHost;
  $("planner").hidden = !isHost || boardMode;
  if (isHost) drawPlanner();
  const claudeDm = isHost && Boolean(state?.ai) && !ended && Boolean(backend.dmAsk);
  $("claude-enemies").hidden = !claudeDm;
  $("dm-assistant").hidden = !claudeDm;
  $("ai-dm").hidden = !claudeDm;
  if (claudeDm && !isPractice()) checkPractice();
  drawAiDm();
  // A DM account that opens a character's view gets no player tools: say why.
  for (const note of document.querySelectorAll(".host-player-note")) {
    note.hidden = playsHere();
    note.textContent = "You're the DM on this device, so the player tools (attack cards, Send to the DM, death saves) are hidden here. "
      + (backend.hosted ? "To play a character, sign in on this device with an email that isn't on the DM list." : "Players open the table link on their own phones.");
  }
  $("board-link").href = "?room=" + room + "&board=1";
  $("dm-jump-tv").href = $("board-link").href;
  drawDmList();
  if (isHost) drawEncounter();
  drawNarration();
  drawCombat();
  if (!isHost && currentTab === "dm") showTab("scene");
  if (isHost && storage.get(TAB_KEY) === "dm" && currentTab !== "dm") showTab("dm");
  if (!isHost) stopMic();
}

let poll;
// Tables this browser joined, so a player who lands on the home page can get
// back to the DM's table instead of starting their own.
const RECENT_KEY = "dnd-recent-tables";
function recentTables() {
  try {
    return JSON.parse(storage.get(RECENT_KEY) ?? "[]").filter(entry => Date.now() - entry.at < tableAge);
  } catch {
    return [];
  }
}
function rememberTable(code) {
  storage.set(RECENT_KEY, JSON.stringify([{ code, at: Date.now() }, ...recentTables().filter(entry => entry.code !== code)].slice(0, 5)));
}
const tableLabel = code => "Table " + code.slice(0, 4).toUpperCase();

// ── Themes (per phone; src/theme.js applies the saved one before drawing) ──
const THEMES = [
  ["arena", "Arena", "Dark, red and gold", ["#0e0f12", "#e5383b", "#c9a84c"]],
  ["parchment", "Parchment", "Light, like an old map", ["#efe6d2", "#a8322d", "#8a6a1f"]],
  ["arcane", "Arcane", "Midnight blue and violet", ["#0b0d1a", "#8b5cf6", "#f0c060"]],
  ["wildwood", "Wildwood", "Forest green and amber", ["#0d1410", "#e0862f", "#d8c06a"]]
];
function drawThemePickers() {
  const current = document.documentElement.dataset.theme || "arena";
  for (const picker of document.querySelectorAll(".theme-picker")) {
    picker.replaceChildren(...THEMES.map(([id, name, blurb, colors]) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "theme-option" + (id === current ? " is-active" : "");
      option.setAttribute("role", "radio");
      option.setAttribute("aria-checked", String(id === current));
      const swatch = document.createElement("div");
      swatch.className = "theme-swatch";
      swatch.append(...colors.map(color => { const dot = document.createElement("i"); dot.style.background = color; return dot; }));
      const title = document.createElement("strong");
      title.textContent = name;
      const note = document.createElement("span");
      note.textContent = blurb;
      option.append(swatch, title, note);
      option.onclick = () => {
        window.dndSetTheme?.(id);
        drawThemePickers();
      };
      return option;
    }));
  }
}
drawThemePickers();

// ── First visit: a short "how this works" walkthrough, once per phone. ──
const WELCOME_KEY = "dnd-welcomed";
const WELCOME_STEPS = [
  ["Pick your character", "Tap your name at the top. After that your hero sits there with your HP: tap it for your sheet, or Switch to play someone else."],
  ["Watch the Scene", "The DM narrates out loud and the latest update shows on the Scene tab. Tell the table what you do in the box under it."],
  ["When a fight starts", "The Combat tab opens by itself. The card at the top always shows your next step (roll initiative, attack, send the hit to the DM, end your turn) with a button that does it."],
  ["Stuck? Help is one tap away", "Moves suggests things your character can do right now. The round 🎲 Roll button rolls any dice. HP, spell slots, and rages are on the Sheet tab. Tap ? at the top to see this again."]
];
let welcomeStep = 0;
function drawWelcome() {
  const [title, text] = WELCOME_STEPS[welcomeStep];
  $("welcome-step").textContent = "HOW IT WORKS · " + (welcomeStep + 1) + " OF " + WELCOME_STEPS.length;
  $("welcome-title").textContent = title;
  $("welcome-text").textContent = text;
  // The 60-second video sits on the first card only.
  $("welcome-video").hidden = welcomeStep !== 0;
  $("welcome-dots").replaceChildren(...WELCOME_STEPS.map((_, index) => {
    const dot = document.createElement("i");
    if (index === welcomeStep) dot.className = "is-on";
    return dot;
  }));
  $("welcome-back").disabled = welcomeStep === 0;
  $("welcome-next").textContent = welcomeStep === WELCOME_STEPS.length - 1 ? "Let's play" : "Next";
}
function openWelcome() {
  welcomeStep = 0;
  drawWelcome();
  $("welcome").hidden = false;
  document.body.classList.add("no-scroll");
  $("welcome-next").focus();
}
// Players only (the DM can open it with ?), once the table has loaded.
function maybeWelcome() {
  if (storage.get(WELCOME_KEY) || ended || $("table").hidden) return;
  if (!state) return void setTimeout(maybeWelcome, 500);
  if (!isHost) openWelcome();
}
function closeWelcome() {
  $("welcome").hidden = true;
  document.body.classList.remove("no-scroll");
  storage.set(WELCOME_KEY, "1");
}
$("welcome-next").onclick = () => {
  if (welcomeStep === WELCOME_STEPS.length - 1) return closeWelcome();
  welcomeStep += 1;
  drawWelcome();
};
$("welcome-back").onclick = () => { welcomeStep = Math.max(0, welcomeStep - 1); drawWelcome(); };
$("welcome-skip").onclick = closeWelcome;
$("help").onclick = openWelcome;

// Sheet tab: the long character sheet folded, and D&D basics open only for a
// player at their first table, until they choose otherwise (remembered on this phone).
for (const id of ["character-library", "rules-basics"]) {
  const saved = storage.get("dnd-open:" + id);
  $(id).open = saved === null ? id === "rules-basics" && firstSteps.active : saved === "1";
  $(id).addEventListener("toggle", () => storage.set("dnd-open:" + id, $(id).open ? "1" : "0"));
}

// ── TV board: ?room=…&board=1 shows a read-only, big-text view of the table
// (scene, combat order, party HP) for a screen everyone can see. Enemies show
// only as Healthy, Bloodied, or Down, even when the DM's account opens it. ──
const boardMode = new URLSearchParams(location.search).get("board") === "1";
// ── TV board: a stage, not a transcript ─────────────────────────────────
// The DM's post plays a passage at a time, like captions; the last few
// moments sit in a strip under it; the party are portraits with HP rings; in
// a fight a turn track runs across the top; big moments get a full-screen
// flash. Nothing scrolls.
const board = { sceneId: null, passages: [], page: 0, timer: 0, seen: null, enemies: new Map(), hp: new Map(), combat: false, flashes: [], flashing: false };
// Short enough for a track chip or a portrait: "Roan", "Logan", "Croupier 2".
const shortName = (name, enemy = false) => {
  const plain = name.replace(/^The /, "");
  if (plain.length <= 12) return plain;
  const words = plain.split(/\s+/);
  return enemy ? words.slice(-2).join(" ") : words[0];
};
const initials = name => name.replace(/^The /, "").split(/\s+/).filter(word => !/^(the|of)$/i.test(word)).slice(0, 2).map(word => word[0]).join("").toUpperCase();
function boardPage(page) {
  clearTimeout(board.timer);
  board.page = Math.max(0, Math.min(board.passages.length - 1, page));
  const scene = $("board-scene");
  scene.classList.remove("is-in");
  void scene.offsetWidth; // restart the fade
  scene.textContent = board.passages[board.page] ?? "";
  scene.classList.add("is-in");
  $("board-pages").replaceChildren(...(board.passages.length > 1 ? board.passages.map((_, index) => {
    const dot = document.createElement("i");
    if (index === board.page) dot.className = "is-on";
    else if (index < board.page) dot.className = "is-read";
    return dot;
  }) : []));
  // Long enough to read aloud slowly, then the next passage; it rests on the last.
  if (board.page < board.passages.length - 1) {
    const words = (board.passages[board.page] ?? "").split(/\s+/).length;
    board.timer = setTimeout(() => boardPage(board.page + 1), Math.min(22000, Math.max(7000, words * 380)));
  }
}
document.addEventListener("keydown", event => {
  if (!boardMode) return;
  if (event.key === "ArrowRight" || event.key === " ") boardPage(board.page + 1);
  if (event.key === "ArrowLeft") boardPage(board.page - 1);
});
function boardFlash(text, kind = "") {
  board.flashes.push({ text, kind });
  if (boardSoundOn()) SOUNDS[kind]?.();
  // Big moments are called out too ("Natural 20, Roan!"), after what's being read.
  if (boardVoiceOn() && "speechSynthesis" in window && !(voiceAudio && !voiceAudio.paused)) speak(text.replace(" · ", ", ").toLowerCase().replace(/^./, c => c.toUpperCase()) + "!");
  if (board.flashing) return;
  const next = () => {
    const flash = board.flashes.shift();
    if (!flash) { board.flashing = false; $("board-flash").hidden = true; return; }
    board.flashing = true;
    // Hidden for a frame, so each queued flash replays its animation.
    $("board-flash").hidden = true;
    void $("board-flash").offsetWidth;
    $("board-flash").className = "board-flash" + (flash.kind ? " is-" + flash.kind : "");
    $("board-flash-text").textContent = flash.text;
    $("board-flash").hidden = false;
    setTimeout(next, 3200);
  };
  next();
}
// ── Game night on the TV: cinematics for natural 20s and 1s, loot opening
// like a chest, one at a time; and the awards ceremony. ──
board.shows = [];
board.show = null;
function boardShow(item) {
  board.shows.push(item);
  if (!board.show) nextShow();
}
// This fight's posts, oldest first: the ones the TV kept since it saw the
// fight begin; or, for a TV that opened mid-fight, the room's latest posts
// after the last fight ended (fightEnd), so the last fight's hits never count
// toward this one (see fightPostsAfter).
function currentFightPosts() {
  if (board.fightLog?.size) return [...board.fightLog.entries()].sort((a, b) => a[0] - b[0]).map(([, action]) => action);
  if (board.fightFrom != null) return [];
  return fightPostsAfter(state.actions, state.fightEnd);
}
// ⚖️ Momentum: a tug-of-war bar over the stage in a fight. It reads the
// fight's own posts (all of them, kept by id, when the TV saw the fight
// begin; the room's latest otherwise). When the knob reaches either end the
// TV calls it once ("THE PARTY SURGES" / "THE TIDE TURNS"); the next call
// waits until the knob has come back toward the middle.
function drawMomentum(combat, first) {
  const bar = $("board-momentum");
  if (!combat) { bar.hidden = true; board.momentumArmed = true; board.momentumPin = null; return; }
  const posts = currentFightPosts();
  const { value, moves } = momentum(posts, (state.party ?? []).map(member => member.name));
  bar.hidden = !moves;
  const share = momentumPercent(value);
  $("board-momentum-knob").style.left = share + "%";
  $("board-momentum-fill").style.setProperty("--from", Math.min(share, 50) + "%");
  $("board-momentum-fill").style.setProperty("--to", Math.max(share, 50) + "%");
  bar.classList.toggle("is-party", value > 0);
  bar.classList.toggle("is-foes", value < 0);
  // ⏳ A side that keeps the knob pinned into a third round gets a quiet tag
  // at its end of the bar: no flash, no voice.
  const round = Number(combat.round) || 0;
  board.momentumPin = momentumPin(board.momentumPin, value, round);
  const held = momentumHeld(board.momentumPin, round);
  const tag = $("board-momentum-held");
  tag.hidden = !held;
  tag.textContent = held;
  tag.classList.toggle("is-party", board.momentumPin?.side === "party");
  tag.classList.toggle("is-foes", board.momentumPin?.side === "foes");
  bar.setAttribute("aria-label", "Momentum: " + (value >= 4 ? "the party has it" : value <= -4 ? "the foes have it" : "even") + (held ? ", held " + held : ""));
  const { surge, armed } = momentumSurge(value, board.momentumArmed ?? true);
  board.momentumArmed = armed;
  // A TV opening mid-surge notes it rather than calling it.
  if (surge && !first) boardFlash(surge === "party" ? "THE PARTY SURGES" : "THE TIDE TURNS", surge === "party" ? "gold" : "dark");
}
// 🤝 Tag teams: two heroes landing hits on the same foe back to back flash
// "TAG TEAM", a third joining "PILE-ON", four or more "FULL ASSAULT". Each
// combo is called once, by the id of the post that made it (the id alone: a
// TV that opened mid-fight reads the room's latest posts, so an old combo
// can shrink as its first hit leaves that window, and must not come back as
// new); a TV that opens mid-fight notes the combos already made rather than
// calling them.
function drawTagTeams(combat, first) {
  if (!combat) { board.tagSeen = null; board.assaultPlayed = null; return; }
  const posts = currentFightPosts();
  const combos = tagTeams(posts, (state.party ?? []).map(member => member.name)).filter(combo => combo.id != null);
  const key = combo => combo.id;
  if (!board.tagSeen || first) { board.tagSeen = new Set(combos.map(key)); return; }
  const fresh = combos.filter(combo => !board.tagSeen.has(key(combo)));
  for (const combo of fresh) board.tagSeen.add(key(combo));
  const best = bestTagTeam(fresh);
  if (!best) return;
  const flash = tagTeamFlash(best);
  // ⚡ A full assault waits a moment: if its foe goes down as a boss or the
  // last enemy, the finishing-blow card carries it instead (see drawBoard).
  if (best.size < 4) { boardFlash(flash.text, flash.kind); return; }
  // A second one landing while the first still waits plays the first now.
  if (board.assaultHold) { clearTimeout(board.assaultHold.timer); board.assaultHold.play(); }
  const play = () => { board.assaultHold = null; (board.assaultPlayed ??= new Set()).add(best.id); boardFlash(flash.text, flash.kind); };
  board.assaultHold = { id: best.id, play, timer: setTimeout(play, ASSAULT_HOLD_MS) };
}
// 🦹 The nemesis walks in: once per fight, when one of the fight's enemies is
// the journal's nemesis. A TV that opened mid-fight (no fightFrom) only notes
// it, and a boss walkout for the same villain already says it.
function drawNemesisEntrance(combat, first) {
  if (!combat) { board.nemesisIn = false; return; }
  if (board.nemesisIn) return;
  const nemesis = cleanNemesis(journal?.nemesis);
  if (!nemesisInFight(nemesis, combat.enemies)) return;
  board.nemesisIn = true;
  if (first || board.fightFrom == null || ended) return;
  const walkout = [board.show, ...board.shows].some(show => show?.type === "boss" && String(show.name ?? "").toLowerCase().includes(nemesis.name.toLowerCase()));
  const card = nemesisEntrance(nemesis);
  if (card && !walkout) boardShow({ type: "nemesis", ...card });
}
// 🦹 The nemesis got away (more escapes than the TV last saw), or was beaten
// for good. The first look at the journal only notes where they stand.
let boardNemesisSeen;
function drawBoardNemesis() {
  const now = cleanNemesis(journal?.nemesis);
  if (boardNemesisSeen === undefined || ended) { boardNemesisSeen = now; return; }
  const before = boardNemesisSeen;
  boardNemesisSeen = now;
  const away = nemesisGetaway(before, now);
  if (away) boardShow({ type: "nemesis", ...away });
  const fallen = nemesisFallen(before, now);
  if (fallen) boardFlash(fallen.text, fallen.kind);
}
// A finishing-blow card that carries the held full assault plays it, once.
function foldAssault(show) {
  if (show.assault == null || board.assaultHold?.id !== show.assault) return;
  clearTimeout(board.assaultHold.timer);
  board.assaultHold = null;
}
// This fight's posts, kept by id as they arrive (see drawBoard).
function keepFightPosts(actions) {
  // A read whose oldest post is newer than every post kept so far may have
  // skipped some (a missed batch, a reconnect): the report reads the log then.
  const kept = board.fightLog.size ? Math.max(...board.fightLog.keys()) : null;
  const fresh = (actions ?? []).map(action => Number(action?.id) || 0).filter(id => id > board.fightFrom);
  if (kept != null && fresh.length && Math.min(...fresh) > kept + 1) board.fightGap = true;
  for (const action of actions ?? []) {
    const id = Number(action?.id) || 0;
    if (id > board.fightFrom) board.fightLog.set(id, action);
  }
}
// to: the fight's last post (the room's fightEnd, or else the newest post the
// TV saw while the fight was on). Anything posted after it, once the fight is
// over, isn't part of this fight.
async function showFightReport(from, kept, rounds, won, gap = false, to = null) {
  const inFight = id => id > from && (to == null || id <= to);
  const posts = new Map([...(kept ?? [])].filter(([id]) => inFight(id)));
  const ids = [...posts.keys()];
  // A gap after the fight's first post, or between two reads: the TV missed
  // some, so read the log.
  if (backend.sessionLog && !isPractice() && (gap || !ids.length || Math.min(...ids) > from + 1)) {
    const log = await backend.sessionLog(room).catch(() => null);
    for (const action of log?.actions ?? []) {
      const id = Number(action?.id) || 0;
      if (inFight(id) && !posts.has(id)) posts.set(id, action);
    }
  }
  const actions = [...posts.entries()].sort((a, b) => a[0] - b[0]).map(([, action]) => ({ name: action.name, text: inspireShown(action.text) }));
  const report = fightRecap(actions, (state?.party ?? []).map(member => member.name), { rounds, won });
  // After the VICTORY flash has had its moment.
  if (report) setTimeout(() => boardShow({ type: "report", ...report }), won ? 3000 : 0);
}
function nextShow() {
  const item = board.shows.shift();
  board.show = item ?? null;
  $("board-cine").hidden = $("board-loot").hidden = $("board-boss").hidden = $("board-death").hidden = $("board-door").hidden = $("board-ballad").hidden = $("board-tray").hidden = $("board-report").hidden = $("board-credits").hidden = $("board-hero").hidden = $("board-chapter").hidden = $("board-nemesis").hidden = true;
  clearTimeout(board.balladTimer);
  if (!item) return;
  const box = $({ cine: "board-cine", loot: "board-loot", boss: "board-boss", death: "board-death", door: "board-door", ballad: "board-ballad", tray: "board-tray", chapter: "board-chapter", report: "board-report", credits: "board-credits", hero: "board-hero", nemesis: "board-nemesis" }[item.type]);
  void box.offsetWidth; // replay the animation
  if (item.type === "boss") showBoss(item);
  else if (item.type === "death") showDeath(item);
  else if (item.type === "door") showDoor(item);
  else if (item.type === "ballad") showBallad(item);
  else if (item.type === "tray") showTray(item);
  else if (item.type === "chapter") showChapter(item);
  else if (item.type === "report") showReport(item);
  else if (item.type === "credits") showCredits(item);
  else if (item.type === "hero") showHero(item);
  else if (item.type === "nemesis") showNemesis(item);
  else if (item.type === "cine") {
    box.className = "board-cine" + (item.roll.face === 1 ? " is-fumble" : "");
    $("board-cine-title").textContent = cinematicTitle(item.roll);
    $("board-cine-who").textContent = item.roll.who;
    $("board-cine-label").textContent = item.roll.label;
    $("board-cine-line").className = "cine-line";
    $("board-cine-line").textContent = item.line;
    if (boardSoundOn()) SOUNDS[item.roll.face === 20 ? "gold" : "dark"]();
    // The call first, then the line (Claude's, if it has arrived by then).
    showSay(cinematicTitle(item.roll).replace("!", "") + ", " + item.roll.who + "!");
    setTimeout(() => { if (board.show === item) showSay(item.line); }, 2600);
  } else {
    box.className = "board-loot is-" + item.rarity.key;
    $("board-loot-rarity").textContent = item.rarity.key === "common" ? "Found" : item.rarity.label;
    $("board-loot-item").textContent = item.item;
    $("board-loot-detail").textContent = item.detail.replace(/^(legendary|very rare|rare|uncommon|common)\.\s*/i, "");
    $("board-loot-who").textContent = "→ " + item.who;
    if (boardSoundOn()) { SOUNDS.dice(); setTimeout(() => { if (board.show === item) SOUNDS.gold(); }, 1900); }
    setTimeout(() => { if (board.show === item) showSay(item.who + " found " + item.item + "!"); }, 2300);
  }
  box.hidden = false;
  setTimeout(() => { if (board.show === item) nextShow(); }, item.ms ?? SHOW_MS[item.type] ?? 8000);
}
const SHOW_MS = { cine: 7500, loot: 8500, boss: 9000, death: 7500, door: 7000, tray: 3600, chapter: 6500, report: 11000, hero: 6500, nemesis: 8000 };
// The battle report: the damage bars grow in, the MVP is crowned, then the
// fight's biggest moments.
function showReport(item) {
  $("board-report").className = "board-report" + (item.title === "Victory" ? " is-won" : "");
  $("board-report-kicker").textContent = item.kicker;
  $("board-report-title").textContent = item.title;
  renderInto($("board-report-bars"), item.bars.map((bar, index) => {
    const row = element("li", bar.mvp ? "is-mvp" : "");
    const fill = element("span", "report-fill");
    fill.style.setProperty("--share", bar.share + "%");
    fill.style.setProperty("--delay", (0.4 + index * 0.25) + "s");
    row.append(element("b", "", (bar.mvp ? "👑 " : "") + bar.name), fill, element("em", "", bar.dealt + (bar.crits ? " · " + bar.crits + "💥" : "")));
    return row;
  }));
  // Dot's art (Dec 16): the victory crest behind the title, only for a won
  // fight; the MVP crown glints (a still crown under Reduce Motion or where
  // the WebM can't play). Media that fails to load just stays hidden.
  const won = item.title === "Victory";
  const crest = $("board-report-crest");
  crest.hidden = !won;
  crest.onerror = () => { crest.hidden = true; };
  if (won && !crest.getAttribute("src")) crest.src = "art/battle-report/victory-crest.svg";
  reportCrown(item);
  $("board-report-mvp").hidden = !item.mvp;
  $("board-report-mvp").textContent = item.mvp ? "🌟 Fight MVP: " + item.mvp.name + (item.mvp.why ? " (" + item.mvp.why + ")" : "") : "";
  renderInto($("board-report-lines"), item.lines.map(line => element("li", "", line)));
  // A won fight gets Dot's four-second victory sting (sound on and audio
  // already unlocked; else the usual chime). A retreat or truce never does.
  if (boardSoundOn() && !(won && playSting("art/battle-report/victory-sting.mp3", item, 0.8, SOUNDS.gold))) SOUNDS.gold();
  setTimeout(() => { if (board.show === item) showSay(item.say); }, 1500);
}
function reportCrown(item) {
  const crown = $("board-report-crown");
  crown.replaceChildren();
  crown.hidden = !item.mvp;
  if (!item.mvp) return;
  const still = () => {
    const image = new Image();
    image.alt = "";
    image.onerror = () => { crown.hidden = true; };
    image.src = "art/battle-report/mvp-crown-static.png";
    crown.replaceChildren(image);
  };
  const probe = document.createElement("video");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !probe.canPlayType('video/webm; codecs="vp9"')) { still(); return; }
  Object.assign(probe, { muted: true, playsInline: true, autoplay: true, loop: false, src: "art/battle-report/mvp-crown-loop.webm" });
  probe.setAttribute("aria-hidden", "true");
  probe.onerror = () => { if (board.show === item) still(); };
  probe.onended = () => { if (board.show === item) still(); };
  crown.replaceChildren(probe);
  // The glint plays as the MVP line rises (see .report-mvp's delay).
  setTimeout(() => { if (board.show === item) probe.play().catch(() => still()); }, 1800);
}
// A hero's entrance: their emblem, name and class, then what they're known for.
function showHero(item) {
  $("board-hero").classList.toggle("is-level", item.variant === "level");
  $("board-hero").classList.toggle("is-down", item.variant === "down");
  $("board-hero").classList.toggle("is-blood", item.variant === "blood");
  $("board-hero").classList.toggle("is-feat", item.variant === "feat");
  $("board-hero").classList.toggle("is-crest", Boolean(item.crest || item.medal));
  $("board-hero-kicker").textContent = (item.icon ?? "⚔️") + " " + item.kicker;
  const emblem = $("board-hero-emblem");
  emblem.textContent = item.initials;
  // A roll-call entrance shows Dot's crest for the hero's class (the
  // initials if it can't load); the name stays text below it.
  if (item.crest) {
    const crest = new Image();
    crest.className = "hero-crest";
    crest.alt = "";
    crest.onerror = () => { if (board.show === item) { $("board-hero").classList.remove("is-crest"); emblem.textContent = item.initials; } };
    crest.src = "art/crests/" + encodeURIComponent(item.crest) + ".svg";
    emblem.replaceChildren(crest);
  }
  // A feat shows Dot's medallion for it (the feat's emoji if it can't load);
  // the feat's name stays text below, so the art is decorative.
  if (item.medal) {
    const medal = new Image();
    medal.className = "hero-crest hero-medal";
    medal.alt = "";
    medal.onerror = () => { if (board.show === item) { $("board-hero").classList.remove("is-crest"); emblem.textContent = item.initials; } };
    medal.src = "art/feats/" + encodeURIComponent(item.medal) + ".svg";
    emblem.replaceChildren(medal);
  }
  $("board-hero-name").textContent = item.name;
  $("board-hero-role").textContent = item.role;
  $("board-hero-role").hidden = !item.role;
  renderInto($("board-hero-lines"), item.lines.map(line => element("li", "", line)));
  heroSweep(item);
  if (boardSoundOn() && !(item.crest && rollCallSting(item)) && !(item.medal && playSting("art/feats/unlock.mp3", item, 0.8))) boom();
  setTimeout(() => { if (board.show === item) showSay(item.say); }, 900);
}
// Dot's gold sword sweep over a roll-call entrance (2.5 seconds, decorative).
// None under Reduce Motion, where the still crest stands alone. Screen-blended,
// so a browser that drops the video's transparency shows no black box.
function heroSweep(item) {
  const sweep = $("board-hero-sweep");
  sweep.onended = null;
  sweep.pause();
  sweep.hidden = true;
  if (!item.crest || matchMedia("(prefers-reduced-motion: reduce)").matches || !sweep.canPlayType('video/webm; codecs="vp9"')) return;
  if (!sweep.getAttribute("src")) sweep.src = "art/roll-call-sweep.webm";
  sweep.currentTime = 0;
  sweep.hidden = false;
  sweep.onended = () => { sweep.hidden = true; };
  sweep.play().catch(() => { sweep.hidden = true; });
}
// Dot's entrance sting, once per entrance: only with the TV's sound on and
// audio already unlocked by a tap (it never plays on a fresh load, which
// shows no entrances). False when it can't play, so the usual boom plays.
function rollCallSting(item) {
  return playSting("art/roll-call-sting.mp3", item, 0.8);
}
// A short sting from art/: only while its show is up, with the TV's audio
// already unlocked (false when it can't play, so the caller's own sound plays).
// Each file is fetched and decoded once.
const stingBuffers = new Map();
function playSting(url, item, gain = 0.8, fallback = boom) {
  const ctx = audioContext();
  if (!ctx || ctx.state !== "running") return false;
  const play = buffer => {
    if (board.show !== item) return;
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    level.gain.value = gain;
    source.buffer = buffer;
    source.connect(level).connect(ctx.destination);
    source.start();
  };
  if (stingBuffers.has(url)) { play(stingBuffers.get(url)); return true; }
  fetch(url)
    .then(response => response.ok ? response.arrayBuffer() : Promise.reject(new Error("no sting")))
    .then(data => ctx.decodeAudioData(data))
    .then(buffer => { stingBuffers.set(url, buffer); play(buffer); })
    .catch(() => { if (board.show === item) fallback(); });
  return true;
}
// The end credits: the night's cast and moments roll up the screen like a
// film's, then "To be continued…" holds. Text only.
function showCredits(item) {
  const roll = $("board-credits-roll");
  const line = entry => {
    const row = element("p", "credits-line");
    row.append(element("b", "", entry.name));
    if (entry.note) row.append(element("span", "", entry.note));
    return row;
  };
  const top = [element("p", "credits-kicker", "🎞️ Tonight's episode"), element("p", "credits-title", item.title)];
  const end = element("p", "credits-end", item.end);
  clearInterval(board.creditsTimer);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // No scrolling: the credits turn like pages, six names at most on each,
    // so a long night's list never sits below the screen.
    const pages = [];
    item.sections.forEach((section, index) => {
      for (let at = 0; at < section.lines.length; at += 6) {
        const page = [element("p", "credits-head", section.head), ...section.lines.slice(at, at + 6).map(line)];
        pages.push(index === 0 && at === 0 ? [...top, ...page] : page);
      }
    });
    pages.push([end]);
    let page = 0;
    roll.className = "credits-roll is-paged";
    renderInto(roll, pages[0]);
    board.creditsTimer = setInterval(() => {
      if (board.show !== item || ++page >= pages.length) { clearInterval(board.creditsTimer); return; }
      renderInto(roll, pages[page]);
    }, Math.max(2500, (item.ms - 1000) / pages.length));
  } else {
    const parts = [...top];
    for (const section of item.sections) parts.push(element("p", "credits-head", section.head), ...section.lines.map(line));
    renderInto(roll, [...parts, end]);
    roll.style.setProperty("--roll", Math.max(6, item.ms / 1000 - 3) + "s");
    roll.className = "credits-roll";
    void roll.offsetWidth;
    roll.className = "credits-roll is-rolling";
  }
  if (boardSoundOn()) boom();
  setTimeout(() => { if (board.show === item) showSay(item.title + ". Starring " + item.sections[0].lines.map(entry => entry.name).join(", ") + "."); }, 1500);
  setTimeout(() => { if (board.show === item) showSay(item.end); }, Math.max(4000, item.ms - 3000));
}
// The credits post: read the whole night's story (the room read keeps only
// the newest posts), then roll.
async function rollCredits(scene) {
  const log = backend.sessionLog ? await backend.sessionLog(room).catch(() => null) : null;
  const credits = creditsRoll({
    title: parseCredits(scene.text)?.title || latestChapter(log?.scenes ?? state?.scenes)?.title || "",
    party: state?.party ?? [],
    actions: log?.actions ?? state?.actions ?? [],
    scenes: log?.scenes ?? state?.scenes ?? [],
    journal
  });
  if (credits) boardShow({ type: "credits", ...credits });
}
// A chapter card: the screen letterboxes like a film and the title fades up.
function showChapter(item) {
  $("board-chapter").className = "board-chapter" + (item.sky ? " is-sky" : "") + (item.art ? " is-" + item.art : "");
  drawBoardChapterAtlas(item);
  $("board-chapter-kicker").textContent = item.kicker;
  $("board-chapter-title").textContent = item.title;
  $("board-chapter-line").textContent = item.line ?? "";
  $("board-chapter-line").hidden = !item.line;
  if (boardSoundOn()) boom();
  setTimeout(() => { if (board.show === item) showSay(item.title + (item.line ? ". " + item.line : "")); }, 1200);
}
// Re-resolve shown places when the overlay opens or the journal refreshes.
// A queued card must not display a pin the host just hid.
function drawBoardChapterAtlas(item) {
  const plate = $("board-chapter-plate");
  plate.hidden = Boolean(item.sky || item.art);
  const place = !plate.hidden ? chapterPlace(item, cleanPlaces(journal?.places)) : null;
  if (!plate.hidden) paintChapterPlate(plate, place);
  $("board-chapter-place").hidden = !place;
  $("board-chapter-place").textContent = place ? placeReminder(place) : "";
}
// The dice tray: a 3D die tumbles across the felt and lands on its face, then
// the total (and the DM's call) stamps beside it.
function showTray(item) {
  const { roll } = item;
  $("board-tray").className = "board-tray" + (roll.verdict ? " is-" + roll.verdict : "");
  $("board-tray-who").textContent = roll.who;
  $("board-tray-label").textContent = roll.label;
  $("board-tray-total").className = "tray-total";
  $("board-tray-total").textContent = trayTotal(roll);
  $("board-tray-kind").textContent = "d" + roll.sides;
  const die = createDie(roll.sides, 170);
  $("board-tray-die").replaceChildren(die.canvas);
  if (boardSoundOn()) SOUNDS.dice();
  const landed = () => { if (board.show === item) $("board-tray-total").className = "tray-total is-landed"; };
  die.roll(String(roll.value), { color: "red", reduced: reduceMotion() }).then(landed, landed);
}
// A riddle solved (or given up): the door swings open on the answer.
function showDoor(item) {
  $("board-door").className = "board-door" + (item.solved ? "" : " is-revealed");
  $("board-door-word").textContent = item.solved ? "Solved!" : "The answer was";
  $("board-door-answer").textContent = item.answer;
  if (boardSoundOn()) { boom(); setTimeout(() => { if (board.show === item && item.solved) SOUNDS.gold(); }, 1800); }
}
// The ballad: the lines light up one at a time while the narrator reads it.
const BALLAD_LINE_MS = 3600;
function showBallad(item) {
  $("board-ballad-title").textContent = item.title;
  const lines = item.lines.map(line => element("p", "", line));
  lines.forEach((line, index) => { if (index >= 6) line.className = "is-off"; });
  renderInto($("board-ballad-lines"), lines);
  let at = 0;
  // A moving window of lines, so a long ballad never runs off the screen.
  const WINDOW = 6;
  const step = () => {
    if (board.show !== item) return;
    const start = Math.max(0, Math.min(at - 2, lines.length - WINDOW));
    lines.forEach((line, index) => { line.className = (index < at ? "is-sung" : index === at ? "is-now" : "") + (index < start || index >= start + WINDOW ? " is-off" : ""); });
    at++;
    if (at <= lines.length) board.balladTimer = setTimeout(step, BALLAD_LINE_MS);
  };
  board.balladTimer = setTimeout(step, 1800);
}
// The merchant's price tag, while the newest update is theirs; the old price
// struck through when it moves.
function drawShopTag(latest, first) {
  const deal = !ended && latest ? parseMerchant(latest.text) : null;
  $("board-shop").hidden = !deal;
  if (!deal) return;
  const earlier = state.scenes.slice(0, -1).map(scene => parseMerchant(scene.text)).filter(entry => entry?.kind === "offer" && entry.item === deal.item && entry.name === deal.name).at(-1);
  const was = deal.kind === "offer" && earlier && earlier.price !== deal.price ? earlier.price : null;
  $("board-shop-name").textContent = deal.name;
  $("board-shop-item").textContent = deal.item;
  $("board-shop-was").textContent = was ? gp(was) : "";
  $("board-shop-price").textContent = gp(deal.price);
  $("board-shop-price").className = was ? (deal.price < was ? "is-down" : "is-up") : "";
  $("board-shop-sold").hidden = deal.kind !== "deal";
  if (!first && boardSoundOn()) {
    if (deal.kind === "deal") SOUNDS.gold();
    else if (was && deal.price < was) SOUNDS.dice();
    else if (was) SOUNDS.dark();
  }
}
// The riddle in play fills the stage while the newest update is the riddle
// door's, with the hints so far and a countdown to the next one.
board.riddleTimer = 0;
function drawRiddleBoard(latest) {
  const now = !ended && latest && String(latest.text).startsWith("🚪 ") ? riddleNow(state.scenes) : null;
  const open = now && now.solved === null;
  $("board-riddle").hidden = !open;
  board.riddle = open ? now : null;
  if (!open) { clearInterval(board.riddleTimer); board.riddleTimer = 0; return; }
  $("board-riddle-text").textContent = now.riddle;
  if ($("board-riddle-hints").dataset.key !== now.id + ":" + now.hints.length) {
    $("board-riddle-hints").dataset.key = now.id + ":" + now.hints.length;
    renderInto($("board-riddle-hints"), now.hints.map(hint => element("li", "", hint)));
  }
  const tick = () => {
    const riddle = board.riddle;
    if (!riddle) return;
    const clock = $("board-riddle-clock");
    if (!riddle.every || riddle.hints.length >= 3) { clock.textContent = riddle.every ? "Think hard…" : ""; clock.className = "riddle-clock"; return; }
    const left = Math.max(0, riddle.lastAt + riddle.every * 60000 - Date.now());
    const seconds = Math.ceil(left / 1000);
    clock.textContent = left ? "Next hint in " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "A hint is on its way…";
    clock.className = "riddle-clock" + (left < 15000 ? " is-close" : "");
  };
  tick();
  if (!board.riddleTimer) board.riddleTimer = setInterval(tick, 1000);
}
// A boss's walkout: the lights sweep, the name slams in, then the title and
// the entrance line. The update itself is read aloud like any other.
// The nemesis card: walking into a fight, or slipping away with their grudges.
function showNemesis(item) {
  $("board-nemesis").className = "board-nemesis is-" + item.mode;
  $("board-nemesis-kicker").textContent = item.kicker;
  $("board-nemesis-name").textContent = item.name;
  $("board-nemesis-title").textContent = item.title;
  renderInto($("board-nemesis-lines"), item.lines.map(line => element("li", "", line)));
  if (boardSoundOn()) SOUNDS[item.mode === "escaped" ? "dark" : "sting"]?.();
  setTimeout(() => { if (board.show === item) showSay(item.say); }, 1400);
}
function showBoss(item) {
  $("board-boss").className = "board-boss";
  $("board-boss-name").textContent = item.name;
  $("board-boss-title").textContent = item.title;
  $("board-boss-line").textContent = item.line.length > 220 ? item.line.slice(0, 220).replace(/\s+\S*$/, "") + "…" : item.line;
  if (boardSoundOn()) SOUNDS.sting();
}
// A death save as a cliffhanger: a racing heart and a hidden die, then the
// number lands, the verdict, and the saves so far.
function showDeath(item) {
  const save = item.save;
  const card = $("board-death");
  card.className = "board-death";
  $("board-death-who").textContent = item.who;
  $("board-death-roll").textContent = "?";
  $("board-death-roll").className = "death-roll is-waiting";
  $("board-death-word").textContent = "";
  $("board-death-line").textContent = "";
  const pips = (successes, failures) => {
    const row = (count, mark, kind) => {
      const line = element("div", "death-pip-row is-" + kind);
      for (let n = 1; n <= 3; n++) line.append(element("i", count >= n ? "is-on" : "", count >= n ? mark : ""));
      return line;
    };
    renderInto($("board-death-pips"), [row(successes ?? 0, "✓", "ok"), row(failures ?? 0, "✗", "fail")]);
  };
  // Before the roll: what the board last knew.
  pips(item.before?.successes, item.before?.failures);
  if (boardSoundOn()) for (let beat = 0; beat < 5; beat++) setTimeout(() => { if (board.show === item) SOUNDS.heart(); }, beat * 480);
  setTimeout(() => {
    if (board.show !== item) return;
    $("board-death-roll").textContent = String(save.roll);
    $("board-death-roll").className = "death-roll is-in";
    card.className = "board-death is-" + save.outcome;
    $("board-death-word").textContent = DEATH_WORDS[save.outcome] ?? "";
    pips(save.outcome === "revived" ? 0 : save.successes ?? item.before?.successes, save.outcome === "revived" ? 0 : save.failures ?? item.before?.failures);
    $("board-death-line").textContent = item.line ?? "";
    if (boardSoundOn()) SOUNDS[["success", "revived", "stable"].includes(save.outcome) ? "gold" : "dark"]();
    showSay(item.who + ", " + save.roll + ". " + (DEATH_WORDS[save.outcome] ?? "").toLowerCase().replace(/!$/, "") + "!");
  }, 2600);
}
// The party member at 0 HP: the TV dims, a heartbeat plays (faster with each
// failure) and a banner shows their saves, until they're up, stable or dead.
board.heartTimer = 0;
board.dyingKey = "";
function drawDying(dying) {
  const key = JSON.stringify(dying);
  document.body.classList.toggle("board-dying-on", dying.length > 0);
  if (key !== board.dyingKey) {
    board.dyingKey = key;
    $("board-dying").hidden = !dying.length;
    renderInto($("board-dying"), dying.map(entry => {
      const line = element("p", "dying-line");
      line.append(element("b", "", "💀 " + shortName(entry.name) + " is dying"), element("span", "", "✓".repeat(entry.successes) + "·".repeat(3 - entry.successes) + "  " + "✗".repeat(entry.failures) + "·".repeat(3 - entry.failures)));
      return line;
    }));
    document.body.style.setProperty("--heart", (60 / heartRate(Math.max(0, ...dying.map(entry => entry.failures)))).toFixed(2) + "s");
  }
  if (!dying.length) { clearTimeout(board.heartTimer); board.heartTimer = 0; return; }
  if (board.heartTimer) return;
  const beat = () => {
    const now = board.dying ?? [];
    if (!now.length) { board.heartTimer = 0; return; }
    // The death save card has its own racing heart.
    if (boardSoundOn() && board.show?.type !== "death") SOUNDS.heart();
    board.heartTimer = setTimeout(beat, 60000 / heartRate(Math.max(0, ...now.map(entry => entry.failures))));
  };
  board.heartTimer = setTimeout(beat, 400);
}
// The death saves recorded for each character (kept in their shared resources).
const deathCounts = () => Object.fromEntries((state?.party ?? []).map(member => {
  const used = state.resources?.[member.name]?.used ?? {};
  return [member.name, { successes: Number(used[DEATH_OK]) || 0, failures: Number(used[DEATH_FAIL]) || 0 }];
}));
// Spoken only when this screen reads aloud, and never over a voice clip.
function showSay(text) {
  if (boardVoiceOn() && "speechSynthesis" in window && !(voiceAudio && !voiceAudio.paused)) speak(text);
}
// Claude's line for a cinematic still on screen (or waiting) replaces ours.
function boardFlourish(name, line) {
  if (!line) return;
  const who = shortName(name);
  const target = [board.show, ...board.shows].find(item => item?.type === "cine" && item.roll.who === String(name).replace(/^The /, "").trim() && !item.flourished)
    ?? [board.show, ...board.shows].find(item => item?.type === "cine" && shortName(item.roll.who) === who && !item.flourished)
    ?? [board.show, ...board.shows].find(item => item?.type === "death" && item.name === name && item.line && !item.flourished);
  if (!target) return;
  target.flourished = true;
  target.line = line;
  if (board.show === target && target.type === "death") { if ($("board-death-word").textContent) $("board-death-line").textContent = line; return; }
  if (board.show === target) {
    const lineBox = $("board-cine-line");
    lineBox.className = "cine-line";
    void lineBox.offsetWidth;
    lineBox.className = "cine-line is-swap";
    lineBox.textContent = line;
  }
}
board.awardTimers = [];
board.awardsKey = "";
function boardAwards(awards, instant) {
  const key = awards ? JSON.stringify(awards) : "";
  if (key === board.awardsKey) return;
  board.awardsKey = key;
  for (const timer of board.awardTimers) clearTimeout(timer);
  board.awardTimers = [];
  $("board-awards").hidden = !awards?.length;
  if (!awards?.length) return;
  const grid = () => {
    $("board-award").hidden = true;
    renderInto($("board-award-grid"), awards.map(award => {
      const item = document.createElement("li");
      item.append(element("b", "", award.icon), element("strong", "", award.title), element("span", "", ""));
      item.lastChild.append(element("em", "", award.name), document.createTextNode(award.why ? " · " + award.why : ""));
      return item;
    }));
    $("board-award-grid").hidden = false;
  };
  if (instant || matchMedia("(prefers-reduced-motion: reduce)").matches) { grid(); return; }
  $("board-award-grid").hidden = true;
  $("board-award").hidden = true;
  const at = (ms, run) => board.awardTimers.push(setTimeout(run, ms));
  awards.forEach((award, index) => {
    const start = 2500 + index * 7200;
    at(start, () => {
      const card = $("board-award");
      card.hidden = true;
      void card.offsetWidth;
      $("board-award-icon").textContent = award.icon;
      $("board-award-title").textContent = award.title;
      $("board-award-name").className = "award-name is-drum";
      $("board-award-name").textContent = "…";
      $("board-award-why").textContent = "";
      card.hidden = false;
      showSay("And the " + award.title + " goes to…");
      if (boardSoundOn()) SOUNDS.dice();
    });
    at(start + 2600, () => {
      $("board-award-name").className = "award-name is-in";
      $("board-award-name").textContent = award.name;
      $("board-award-why").textContent = award.why;
      if (boardSoundOn()) SOUNDS.gold();
      showSay(award.name + "!");
    });
  });
  at(2500 + awards.length * 7200, grid);
}

const MOMENT_ICON = { hit: "⚔️", call: "⚔️", miss: "💨", pending: "🎯", roll: "🎲", ask: "⏳", heal: "💚", status: "✨", turn: "⏭️", action: "💬", dm: "📜" };
function momentCard(entry) {
  const { moment } = entry;
  const item = document.createElement("li");
  item.className = "moment is-" + moment.kind + (moment.verdict ? " is-" + moment.verdict : "") + (moment.natural === 20 ? " is-nat20" : moment.natural === 1 ? " is-nat1" : "") + (board.seen && !board.seen.has(entry.id) ? " is-new" : "");
  const icon = element("span", "moment-icon", MOMENT_ICON[moment.kind] ?? "•");
  const body = document.createElement("div");
  body.className = "moment-body";
  const who = element("strong", "", moment.kind === "ask" ? "Waiting on " + moment.who : moment.who);
  // chronicleLine sentences start with the name: say it once.
  const said = moment.text.startsWith(moment.who + " ") ? moment.text.slice(moment.who.length + 1) : moment.text;
  body.append(who, element("span", "", said + (moment.note && moment.kind !== "ask" ? " · " + moment.note : "")));
  item.append(icon, body);
  if (moment.kind === "roll") {
    const total = element("b", "moment-total", String(moment.total));
    if (moment.verdict) total.append(element("small", "", moment.verdict === "success" ? "✓" : "✗"));
    item.append(total);
  }
  return item;
}
// Read aloud (TV board, opt-in per screen): each new DM update is spoken once
// with the browser's own voice. Updates meant for only some characters
// ("🔒 To: …") are never read out: the TV is for everyone.
const BOARD_SOUND = "dnd-board-sound";
const boardSoundOn = () => storage.get(BOARD_SOUND) === "1";
function drawBoardSound() {
  $("board-sound").setAttribute("aria-pressed", String(boardSoundOn()));
  $("board-sound").textContent = "🎵";
  $("board-sound").title = boardSoundOn() ? "Sound effects: on (tap to turn off)" : "Sound effects: off";
  fitBoardHeader();
}
$("board-sound").onclick = () => {
  storage.set(BOARD_SOUND, boardSoundOn() ? "0" : "1");
  if (boardSoundOn()) SOUNDS.gold();
  drawBoardSound();
};
// Music (TV board, opt-in per screen): a quiet soundtrack that follows the
// scene's mood (the same mood that tints the board) and dips while an update
// is read aloud. Made in the browser (music.js): no files, nothing to pay for.
const BOARD_MUSIC = "dnd-board-music";
const boardMusicOn = () => storage.get(BOARD_MUSIC) === "1";
let music = null;
let musicMood = null;
function updateMusic(mood = musicMood) {
  musicMood = mood;
  if (!boardMusicOn()) { music?.stop(); return; }
  const ctx = audioContext();
  if (!ctx) return;
  if (!music) {
    music = createMusic(ctx, { volume: 0.5, ducked: () => speaking() || board.show?.type === "boss" });
    ctx.addEventListener?.("statechange", () => drawBoardMusic());
  }
  music.setMood(mood);
}
function drawBoardMusic() {
  const on = boardMusicOn();
  const locked = on && audio?.state === "suspended";
  $("board-music").setAttribute("aria-pressed", String(on));
  $("board-music").classList.toggle("is-locked", locked);
  $("board-music").title = locked ? "Tap to start the music" : on ? "Music: on (tap to turn off)" : "Music that follows the scene";
  $("board-music").setAttribute("aria-label", $("board-music").title);
  fitBoardHeader();
}
$("board-music").onclick = () => {
  storage.set(BOARD_MUSIC, boardMusicOn() ? "0" : "1");
  updateMusic();
  drawBoardMusic();
};
const BOARD_VOICE = "dnd-board-voice";
const boardVoiceOn = () => storage.get(BOARD_VOICE) === "1";
// Browsers only let a page talk after someone has tapped or pressed a key on
// it. After a reload the setting is still on but the voice is locked: the
// button says so, and the first tap anywhere unlocks it and reads the
// update that came in while it was locked.
let speechUnlocked = Boolean(navigator.userActivation?.hasBeenActive);
let speechWaiting = null;
let speechUnlockedAt = 0;
// The natural voice (hosted app, dnd-voice edge function): OpenAI voices,
// played from an mp3. Off for good on this page once the server says it has
// no key (503); the browser's voices take over.
const AI_VOICES = [["fable", "Fable · storyteller"], ["onyx", "Onyx · deep"], ["ash", "Ash"], ["ballad", "Ballad"], ["verse", "Verse"], ["sage", "Sage"], ["coral", "Coral"], ["nova", "Nova"]];
let aiVoiceOff = !backend.voice;
// How fast updates are read aloud, on every screen and in every voice. The
// default rate is what a new clip starts at (loading one resets playbackRate);
// browsers keep the pitch.
const READ_SPEED = 1.5;
const voiceAudio = typeof Audio === "function" ? new Audio() : null;
if (voiceAudio) voiceAudio.defaultPlaybackRate = voiceAudio.playbackRate = READ_SPEED;
// A moment of silence, played on the first tap so later clips may play.
function silentWav() {
  const samples = 800;
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (at, value) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + samples, true); text(8, "WAVEfmt "); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, 8000, true); view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true); view.setUint16(34, 8, true); text(36, "data"); view.setUint32(40, samples, true);
  bytes.fill(128, 44);
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...bytes));
}
function unlockSpeech() {
  if (speechUnlocked || !("speechSynthesis" in window || voiceAudio)) return;
  speechUnlocked = true;
  speechUnlockedAt = Date.now();
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
  }
  if (voiceAudio && !aiVoiceOff) { voiceAudio.src = silentWav(); voiceAudio.play().catch(() => {}); }
  if (boardMode) drawBoardVoice();
  const waiting = speechWaiting;
  speechWaiting = null;
  if (waiting) readAloud(waiting);
}
for (const type of ["pointerdown", "keydown"]) document.addEventListener(type, unlockSpeech, { capture: true });
function drawBoardVoice() {
  const on = boardVoiceOn();
  const locked = on && !speechUnlocked;
  $("board-voice").setAttribute("aria-pressed", String(on));
  $("board-voice").classList.toggle("is-locked", locked);
  $("board-voice").setAttribute("aria-label", locked ? "Tap to let this screen read aloud" : on ? "Reading aloud: tap to stop" : "Read aloud");
  // Only when it changes: replacing the label mid-tap (the first tap unlocks
  // speech on pointerdown) would make the browser drop that tap's click.
  const label = locked ? " Tap to hear the DM" : on ? " Reading aloud" : " Read aloud";
  if ($("board-voice").textContent !== (locked ? "🔇" : on ? "🔊" : "🔈") + label) {
    $("board-voice").replaceChildren(locked ? "🔇" : on ? "🔊" : "🔈", element("span", "board-voice-label", label));
  }
  drawVoicePick();
}
// The header's buttons float over the board's top row: the round badge keeps
// clear of however wide they are on this screen.
function fitBoardHeader() {
  if (!boardMode) return;
  const buttons = document.querySelector(".hdr-right");
  document.documentElement.style.setProperty("--board-hdr", Math.ceil((buttons?.getBoundingClientRect().width ?? 120) + 24) + "px");
}
window.addEventListener("resize", () => fitBoardHeader());
$("board-voice").onclick = () => {
  // A locked voice is turned on, not off: this tap just unlocked it.
  if (boardVoiceOn() && Date.now() - speechUnlockedAt < 1500) { drawBoardVoice(); return; }
  storage.set(BOARD_VOICE, boardVoiceOn() ? "0" : "1");
  const latest = state?.scenes?.at(-1);
  if (!boardVoiceOn()) stopSpeech();
  else if (useAiVoice() && latest && !sceneAudience(latest.text)) sayScene(latest); // the natural voice reads the update on screen
  else sayAll("Reading the DM's updates aloud."); // in the voice it will use
  drawBoardVoice();
};
// Two voices: the narrator, and a different one for quoted speech (an NPC
// talking), from what this browser has; the pitch tells them apart if it has
// only one.
// The narrator is the voice picked on this screen, else the most natural one
// the browser has (rankVoices); the NPC voice is the next best.
const VOICE_PICK = "dnd-voice-name";
// The picked voice: "ai:fable" for a natural voice, else a browser voice's
// name. Nothing picked: the natural voice when the server has one.
const pickedVoice = () => storage.get(VOICE_PICK) ?? "ai:" + AI_VOICES[0][0];
const useAiVoice = () => !aiVoiceOff && pickedVoice().startsWith("ai:");
function boardVoices() {
  const all = "speechSynthesis" in window ? rankVoices(speechSynthesis.getVoices(), navigator.language || "en-US") : [];
  const narrator = all.find(voice => voice.name === storage.get(VOICE_PICK)) ?? all[0] ?? null;
  // The NPCs share the next few best voices (same language as the narrator).
  const same = all.filter(voice => voice !== narrator && voice.lang === narrator?.lang);
  const pool = (same.length ? same : all.filter(voice => voice !== narrator)).slice(0, 4);
  return { narrator, npc: pool[0] ?? narrator, pool };
}
const voiceLabel = voice => voice.name.replace(/^Microsoft /, "").replace(/ - English.*$/, "").replace(/\s*\(Natural\)/, " · natural");
function drawVoicePick() {
  const pick = $("voice-pick");
  const voices = "speechSynthesis" in window ? rankVoices(speechSynthesis.getVoices(), navigator.language || "en-US") : [];
  const natural = aiVoiceOff ? [] : AI_VOICES;
  pick.hidden = !boardMode || !boardVoiceOn() || natural.length + voices.length < 2;
  if (pick.hidden) { fitBoardHeader(); return; }
  const chosen = useAiVoice() ? pickedVoice() : boardVoices().narrator?.name;
  const option = (value, label) => Object.assign(element("option", "", label), { value, selected: value === chosen });
  pick.replaceChildren(
    ...natural.map(([id, label], index) => option("ai:" + id, "✨ " + label + (index === 0 ? " ★" : ""))),
    ...voices.slice(0, 30).map((voice, index) => option(voice.name, voiceLabel(voice) + (index === 0 && !natural.length ? " ★" : "")))
  );
  fitBoardHeader();
}
if ("speechSynthesis" in window) speechSynthesis.addEventListener?.("voiceschanged", () => drawVoicePick());
$("voice-pick").onchange = () => {
  storage.set(VOICE_PICK, $("voice-pick").value);
  if (!speechUnlocked) return;
  // A preview line, made once per voice on the server and kept: trying
  // voices costs nothing after the first time.
  if (useAiVoice()) sayScene({ id: null, text: "" }, "The torches gutter as the vault door groans open.");
  else sayAll("The torches flicker. \"Who goes there?\" growls the guard.");
};
// A named speaker (cast.js) always gets the same voice and manner: one of the
// NPC voices, with their own pitch and pace.
function speak(text, quoted = false, speaker = "") {
  const voices = boardVoices();
  const line = new SpeechSynthesisUtterance(text);
  const cast = quoted && speaker ? castVoice(speaker) : null;
  line.voice = !quoted ? voices.narrator : cast && voices.pool.length ? voices.pool[Math.floor(nameHash(speaker) / 8) % voices.pool.length] : voices.npc;
  line.rate = (cast ? cast.rate : quoted ? 1 : 0.95) * READ_SPEED;
  line.pitch = cast ? cast.pitch : quoted ? (voices.npc === voices.narrator ? 0.7 : 0.9) : 1;
  speechSynthesis.resume(); // Chrome can leave the queue paused
  speechSynthesis.speak(line);
}
// Says a whole update, in short pieces (Chrome cuts off long ones). Starting
// right after cancel() can drop the first piece in Chrome, so it waits a beat.
// stopSpeech clears that wait too, so stopped or replaced speech never starts late.
let speechTimer = null;
let speechRun = 0; // bumped on every stop, so a natural-voice clip still loading never starts late
function stopSpeech() {
  clearTimeout(speechTimer);
  speechTimer = null;
  speechRun++;
  voiceLoading = false; // a clip still loading belongs to the run just stopped
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  voiceAudio?.pause();
}
const speaking = () => Boolean(("speechSynthesis" in window && speechSynthesis.speaking) || speechTimer || voiceLoading || (voiceAudio && !voiceAudio.paused && !voiceAudio.ended));
// A DM update in the natural voice when there is one (each clip fetched once
// per page), else the browser's voices.
const voiceClips = new Map();
let voiceLoading = false;
async function sayScene(scene, preview = "") {
  const text = preview || plainSpeech(handout(sceneText(scene))?.caption ?? sceneText(scene));
  if (!text) return;
  if (!useAiVoice() || !voiceAudio) { sayAll(text); return; }
  stopSpeech();
  const run = speechRun;
  const voice = pickedVoice().slice(3);
  const key = (scene.id ?? "preview") + ":" + voice + ":" + scene.text;
  try {
    voiceLoading = true;
    drawListen();
    let clip = voiceClips.get(key);
    if (!clip) {
      // Play silence now, inside the tap: a phone (iOS Safari above all) only
      // lets an audio element play later, after the clip arrives, if it
      // already started playing during a tap. Without this the first taps
      // fetched the clip and then failed to play it.
      voiceAudio.src = silentWav();
      voiceAudio.play().catch(() => {});
      clip = URL.createObjectURL(await backend.voice(room, scene.id, voice));
      voiceClips.set(key, clip);
      while (voiceClips.size > 12) { const [old, url] = voiceClips.entries().next().value; URL.revokeObjectURL(url); voiceClips.delete(old); }
    }
    if (run !== speechRun) return;
    voiceAudio.src = clip;
    try {
      await voiceAudio.play();
    } catch (error) {
      // The browser wouldn't play it outside a tap. The clip is ready now, so
      // the next tap on Listen plays it at once (from inside that tap).
      if (error?.name !== "NotAllowedError" || run !== speechRun) throw error;
      listenReady = true;
      return;
    }
  } catch (error) {
    if (run !== speechRun) return;
    // 503 is "no voice key on the server": off for this page. Anything else
    // (a clip still being made elsewhere, a passing error) is just this one.
    if (error?.status === 503) { aiVoiceOff = true; drawVoicePick(); }
    sayAll(text); // the browser's voice, so the table still hears it
  } finally {
    if (run === speechRun) voiceLoading = false;
    drawListen();
  }
}
function sayAll(text) {
  stopSpeech();
  if (!("speechSynthesis" in window)) return;
  const chunks = speechChunks(text);
  speechTimer = setTimeout(() => { speechTimer = null; for (const part of chunks) speak(part.text, part.quoted, part.speaker); }, 80);
}
const plainSpeech = text => String(text).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
function readAloud(scene) {
  // The awards announce themselves one at a time (boardAwards): reading the list would spoil them.
  if (!boardVoiceOn() || !("speechSynthesis" in window || !aiVoiceOff) || sceneAudience(scene.text) || parseAwards(scene.text) || parseChapter(scene.text) || parseCredits(scene.text)) return;
  if ([FIGHT_PAUSED, FIGHT_RESUMED].some(mark => String(scene.text).startsWith(mark))) return; // its title card says it (and the paid voice isn't spent on it)
  if (!speechUnlocked) { speechWaiting = scene; drawBoardVoice(); return; }
  sayScene(scene);
}
// On a phone: tap 🔈 by the current scene to hear it (tap again to stop).
// A private update ("To: …") is read by the browser's voice only.
$("scene-listen").hidden = !("speechSynthesis" in window || !aiVoiceOff);
// One tap plays: while the voice is still being made the button says so, and
// a tap then waits instead of cancelling it (tapping again used to stop the
// clip it had just asked for, so it took several taps to hear anything).
let listenReady = false; // a clip arrived but the browser wanted a tap to play it
let listenTicker = null;
function drawListen() {
  const button = $("scene-listen");
  const loading = voiceLoading;
  const playing = !loading && speaking();
  const label = loading ? "⏳ Getting the voice…" : listenReady ? "▶ Tap to play" : playing ? "⏹ Stop" : "🔈 Listen";
  if (button.textContent !== label) button.textContent = label;
  button.setAttribute("aria-busy", String(loading));
  button.setAttribute("aria-label", loading ? "Getting the voice ready" : playing ? "Stop reading aloud" : "Read the current scene aloud");
  // Keep the label honest until the speech ends (the browser's voice has no
  // single end event across its pieces).
  if ((loading || playing) && !listenTicker) listenTicker = setInterval(drawListen, 400);
  if (!loading && !playing && listenTicker) { clearInterval(listenTicker); listenTicker = null; }
}
voiceAudio?.addEventListener("playing", () => drawListen());
voiceAudio?.addEventListener("ended", () => drawListen());
$("scene-listen").onclick = () => {
  if (voiceLoading) { drawListen(); return; } // still being made: this tap waits for it
  const wasReady = listenReady;
  listenReady = false;
  if (!wasReady && speaking()) { stopSpeech(); drawListen(); return; }
  const scene = myScene();
  if (!scene) { drawListen(); return; }
  if (sceneAudience(scene.text)) sayAll(plainSpeech(sceneText(scene)));
  else sayScene(scene);
  drawListen();
};
// 🏅 Feats of legend: a feat a hero earns tonight plays on the hero card,
// once. The room read keeps only the latest posts, so the TV keeps every post
// it has seen by id (a later edit, like the DM's ✓ applied mark, replaces the
// older copy) and, when it opens, backfills the night from the session log.
// The first room read is the silent baseline. The backfill restores older
// history, but must not mark rolls or applied hits from later reads as seen.
const featLogFeats = log => earnedFeats([...log.values()].sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0)), (state?.party ?? []).map(member => member.name));
function boardFeats(first) {
  if (first || !board.featLog) {
    const log = board.featLog = new Map();
    const baseline = new Map((state.actions ?? []).filter(action => action?.id != null).map(action => [String(action.id), action]));
    const cutoff = Math.max(0, ...[...baseline.keys()].map(id => Number(id) || 0));
    board.feats = null;
    const fill = backend.sessionLog && !isPractice() ? backend.sessionLog(room).catch(() => null) : Promise.resolve(null);
    fill.then(read => {
      if (board.featLog !== log) return;
      for (const action of read?.actions ?? []) {
        const id = String(action?.id ?? "");
        if (id && !log.has(id)) log.set(id, action);
        if (id && Number(id) <= cutoff && !baseline.has(id)) baseline.set(id, action);
      }
      board.feats = new Set(featKeys(featLogFeats(baseline)));
    });
  }
  for (const action of state.actions ?? []) if (action?.id != null) board.featLog.set(String(action.id), action);
  if (!board.feats) return;
  for (const feat of newFeats(board.feats, featLogFeats(board.featLog))) {
    const show = featShow(state.party?.find(member => member.name === feat.hero) ?? { name: feat.hero }, feat);
    if (show) boardShow({ type: "hero", ...show });
  }
}
// ⏸️ The TV while a fight is on hold: Dot's candlelit ruin, the fight's best
// moments one at a time, and a crest that lights as each player's phone joins.
// It steps aside for a while when the DM posts something new.
const HOLD_BEAT_MS = 7000, HOLD_ASIDE_MS = 90000;
function drawBoardHold(latest = null) {
  if (!boardMode || !state) return;
  const box = $("board-hold");
  const held = !ended && state.combat ? heldNow() : "";
  if (!held) {
    box.hidden = true;
    document.body.classList.remove("board-hold-on");
    if (board.hold) { clearInterval(board.hold.timer); board.hold = null; }
    return;
  }
  board.hold ??= { scene: latest?.id ?? null, aside: 0, beat: 0, beats: [], timer: setInterval(turnHoldBeat, HOLD_BEAT_MS) };
  const hold = board.hold;
  if (latest && hold.scene !== latest.id) {
    hold.aside = hold.scene === null || String(latest.text).startsWith(FIGHT_PAUSED) ? 0 : Date.now() + HOLD_ASIDE_MS;
    hold.scene = latest.id;
  }
  box.hidden = Date.now() < hold.aside;
  document.body.classList.toggle("board-hold-on", !box.hidden);
  if (box.hidden) return;
  const combat = state.combat;
  hold.beats = lastTimeBeats(heldPosts(), (state.party ?? []).map(member => member.name));
  setText("board-hold-kicker", "⏸️ Round " + (Number(combat.round) || 1) + (foesLeft(combat) ? " · " + foesLeft(combat) : ""));
  setText("board-hold-up", turnName() ? turnName().replace(/^The /, "") + " is up first" : "");
  const present = hereSet();
  renderInto($("board-hold-party"), fightersIn(state.party, combat, index => isSittingOut(combat, index)).map(({ index, name }) => {
    const member = state.party[index], record = state.hp?.[name];
    const item = element("li", "hold-hero is-" + partyHpStatus(record) + (present.has(index) ? " is-here" : ""));
    const crest = document.createElement("img");
    crest.alt = "";
    crest.src = "art/crests/" + crestFor(member) + ".svg";
    item.append(crest, element("strong", "", shortName(name)), element("span", "", (record ? (record.hp <= 0 ? "Down" : record.hp + " / " + record.max) : "") + (present.has(index) ? " · here" : "")));
    return item;
  }));
  drawHoldBeat();
}
function drawHoldBeat() {
  const hold = board.hold, beat = hold?.beats[hold.beat % Math.max(1, hold.beats.length)];
  $("board-hold-beat").hidden = !beat;
  if (!beat) return;
  const key = beat.id + beat.title;
  if (hold.shown === key) return;
  hold.shown = key;
  const card = $("board-hold-beat");
  card.className = "hold-beat is-" + beat.kind;
  void card.offsetWidth; // replay the entrance
  card.classList.add("is-in");
  const member = state.party.find(entry => entry.name === beat.hero);
  $("board-hold-crest").src = "art/crests/" + crestFor(member) + ".svg";
  setText("board-hold-round", "Last time" + (beat.round ? " · round " + beat.round : ""));
  setText("board-hold-title", beat.title);
  setText("board-hold-line", beat.line);
}
// Between moments, the page behind the lock costs nothing: a hidden tab waits.
function turnHoldBeat() {
  if (!board.hold || document.hidden) return;
  if (board.hold.aside && Date.now() >= board.hold.aside) { board.hold.aside = 0; drawBoard(); }
  if ($("board-hold").hidden) return;
  board.hold.beat += 1;
  drawHoldBeat();
}
function drawBoard() {
  if (!boardMode || !state) return;
  const first = board.seen === null;
  board.seen ??= new Set();
  // The TV is shared even when opened from a signed-in host browser.
  const publicScenes = state.scenes.filter(scene => !sceneAudience(scene.text));
  const latest = publicScenes.at(-1);
  const sceneKey = ended ? "ended" : latest ? latest.id + ":" + latest.text : "none";
  document.body.dataset.mood = sceneMood(latest ? sceneText(latest) : "", Boolean(state.combat) && !ended);
  updateMusic(ended ? null : document.body.dataset.mood);
  drawPicture();
  if (sceneKey !== board.sceneId) {
    if (!first && latest && !ended) readAloud(latest);
    board.sceneId = sceneKey;
    // A split-party update opens with who it's for ("To White Wizard: …").
    // A picture handout fills the stage, with its caption under it.
    const picture = !ended && latest ? handout(sceneText(latest)) : null;
    $("board-picture").hidden = !picture;
    if (picture) { $("board-picture").src = picture.url; $("board-picture").alt = picture.caption || "Handout"; }
    // A "Previously on…" recap gets its title card over the story.
    const recap = !ended && !picture && latest ? previouslyParts(sceneText(latest)) : null;
    $("board-recap").hidden = !recap;
    $("board-recap-title").textContent = recap?.title ?? "";
    document.body.classList.toggle("board-recap-on", Boolean(recap));
    // The awards post plays as a ceremony (or, on a fresh load, shows them all).
    boardAwards(!ended && latest ? parseAwards(sceneText(latest)) : null, first);
    // A boss's walkout plays once, when the DM posts it.
    const boss = !ended && !first && latest ? parseBoss(sceneText(latest)) : null;
    if (boss) boardShow({ type: "boss", ...boss });
    // A merchant's price tag; a riddle door opening; the bard's ballad.
    drawShopTag(latest, first);
    const door = !ended && !first && latest ? String(latest.text).match(/^🚪 (Solved|The answer was): (.+)$/u) : null;
    if (door) boardShow({ type: "door", solved: door[1] === "Solved", answer: door[2] });
    // A new chapter rolls its title card, once per post (an edit doesn't replay it).
    // On a fresh load the chapter is only noted, so editing it later doesn't play it.
    const chapter = !ended && latest ? parseChapter(latest.text) : null;
    board.chapters ??= new Set();
    if (chapter && !first && !board.chapters.has(latest.id)) boardShow({ type: "chapter", kicker: "A new chapter", ...chapter, place: chapterPlace(chapter, cleanPlaces(journal?.places)) });
    if (chapter) board.chapters.add(latest.id);
    // A fight paused, and picked back up: a title card each.
    const pausedAt = !ended && !first && latest && String(latest.text).startsWith(FIGHT_PAUSED);
    const backAt = !ended && !first && latest && String(latest.text).startsWith(FIGHT_RESUMED);
    if (pausedAt || backAt) boardShow({ type: "chapter", kicker: "Round " + (state.combat?.round ?? 1), title: pausedAt ? "To be continued…" : "Back to the fight!", art: pausedAt ? "paused" : "resumed",
      line: turnName() ? turnName().replace(/^The /, "") + (pausedAt ? " is up when you're back." : " is up.") : "" });
    // Camp breaks: a new game night opens with a morning card.
    const dawn = !ended && !first && latest && String(latest.text).startsWith(CAMP_BREAK);
    if (dawn) boardShow({ type: "chapter", kicker: "🌅", title: "Camp breaks", line: "The road is waiting.", sky: true });
    // The end credits roll once per post, never on a fresh load.
    const credits = !ended && latest ? parseCredits(latest.text) : null;
    board.credits ??= new Set();
    if (credits && !first && !board.credits.has(latest.id)) rollCredits(latest).catch(() => {});
    if (credits) board.credits.add(latest.id);
    const ballad = !ended && !first && latest ? parseBallad(latest.text) : null;
    if (ballad) boardShow({ type: "ballad", ...ballad, ms: 3000 + ballad.lines.length * BALLAD_LINE_MS + 2500 });
    board.passages = ended ? ["The session has ended."] : picture ? [picture.caption || "A handout from the DM"] : recap ? scenePassages(recap.body || "…") : credits ? [(credits.title || "That's a wrap") + ". To be continued…"] : chapter ? [chapter.title + (chapter.line ? ". " + chapter.line : "")] : parseCampScene(latest?.text) ? ["Spend your two evenings on your phone, any time before the next game."] : scenePassages(sceneText(latest) || "Waiting for the DM.");
    boardPage(0);
  }
  drawBoardHold(latest);
  drawRiddleBoard(latest);
  drawVoteBoard();
  drawTavernBoard();
  drawCampBoard();
  const before = publicScenes.at(-2);
  $("board-previously").hidden = !before;
  const beforeText = before ? sceneText(before) : "";
  $("board-previously").textContent = before ? "Before this — " + (beforeText.length > 170 ? beforeText.slice(0, 170).replace(/\s+\S*$/, "") + "…" : beforeText) : "";

  // Moments since the DM's latest post: an attack's call is folded into its
  // hit, an answered roll request into its roll.
  const actions = (state.actions ?? []).filter(action => (!latest || action.created >= latest.created) && !parseBallot(action.text) && !isTwistPost(action.text) && !isRoundCall(action.text))
    .map(action => ({ id: "a" + action.id, at: action.created, name: action.name, raw: String(action.text), moment: boardMoment(action.name, inspireShown(action.text)) }))
    .filter(entry => entry.moment);
  // A roll request closes when its own answer arrives: the same label from
  // the same character, one answer per check or save (as on their phone).
  const answeredAsks = new Set();
  for (const answer of actions.filter(entry => entry.moment.kind === "roll")) {
    const open = actions.find(entry => entry.moment.kind === "ask" && entry.name === answer.name && Number(entry.id.slice(1)) < Number(answer.id.slice(1))
      && (parseRollAsk(entry.raw)?.kind === "attack" || !answeredAsks.has(entry.id))
      && answersRollAsk(answer.raw, parseRollAsk(entry.raw)));
    if (open) answeredAsks.add(open.id);
  }
  const shown = actions.filter((entry, index) => {
    const later = actions.slice(index + 1);
    if (entry.moment.kind === "call") return !later.some(next => next.moment.kind === "hit" && next.moment.who === entry.moment.who && next.moment.enemy === entry.moment.enemy);
    if (entry.moment.kind === "ask") return !answeredAsks.has(entry.id);
    return true;
  }).slice(-3); // the newest one is twice as wide, so it's never cut short
  renderInto($("board-moments"), shown.map(momentCard));
  $("board-moments").hidden = !shown.length;

  // Big moments, once each: a natural 20 or 1, a critical hit.
  if (!first) {
    for (const entry of actions) {
      if (board.seen.has(entry.id)) continue;
      const { moment } = entry;
      // A natural 20, a critical hit or a natural 1 gets its own cinematic; a
      // find opens like a chest; Claude's line for a cinematic replaces ours.
      const natural = naturalRoll(entry.name, entry.raw);
      const loot = lootFound(entry.raw);
      // Every death save plays as a cliffhanger (a natural 20 or 1 there too, with its line).
      // ⬆️ A level-up plays on the hero card, the new level in its emblem.
      const levelUp = parseLevelUp(entry.raw);
      if (levelUp) {
        const show = levelUpShow(state.party?.find(member => member.name === entry.name) ?? { name: entry.name }, levelUp);
        if (show) boardShow({ type: "hero", ...show });
        continue;
      }
      const save = parseDeathSave(entry.raw);
      if (save) {
        const before = deathBefore(save) ?? board.deathCounts?.[entry.name] ?? null;
        boardShow({ type: "death", who: shortName(entry.name), name: entry.name, save, before, line: natural ? cinematicLine(natural, entry.id) : "" });
        continue;
      }
      // Any other roll tumbles in the dice tray (a couple waiting at most, so
      // a busy fight never backs up the cinematics); the tray plays the rattle.
      const tray = natural || loot ? null : trayRoll(entry.name, entry.raw);
      if (tray && board.shows.filter(show => show.type === "tray").length < TRAY_QUEUE) boardShow({ type: "tray", roll: tray });
      else if (moment.kind === "roll" && boardSoundOn() && !natural) SOUNDS.dice();
      if (natural) boardShow({ type: "cine", roll: natural, line: cinematicLine(natural, entry.id) });
      else if (loot) boardShow({ type: "loot", who: shortName(entry.name), ...loot, rarity: lootRarity(loot.item, loot.detail) });
      else if (isFlourish(entry.raw)) boardFlourish(entry.name, flourishText(entry.raw));
    }
  }
  for (const entry of actions) board.seen.add(entry.id);

  // The fight: a turn track, the turn called out over the stage.
  const combat = state.combat;
  document.body.classList.toggle("board-combat", Boolean(combat));
  $("board-track").hidden = $("board-round").hidden = $("board-turn").hidden = !combat;
  // Where the enemies stand (Melee, Near, Far), and the spells and effects running.
  const standingEnemies = (combat?.enemies ?? []).filter(enemy => enemy.status !== "down");
  $("board-zones").hidden = !combat || !standingEnemies.length;
  if (combat) {
    renderInto($("board-zones"), ZONES.map(zone => {
      const column = element("div", "board-zone is-" + zone.toLowerCase());
      const here = standingEnemies.filter(enemy => zoneOf(enemy) === zone);
      column.append(element("b", "", { Melee: "⚔️ Melee", Near: "🏹 Near", Far: "🔭 Far" }[zone]));
      for (const enemy of here) column.append(element("span", "board-zone-enemy is-" + enemy.status, shortName(enemy.name, true)));
      if (!here.length) column.append(element("span", "board-zone-empty", "—"));
      return column;
    }));
    drawBoardMap();
    const effects = effectsNow();
    $("board-effects").hidden = !effects.length;
    renderInto($("board-effects"), effects.map(effect => element("li", effect.left === 1 ? "is-ending" : "", "⏳ " + effectText(effect))));
  } else { $("board-effects").hidden = true; $("board-map").hidden = true; $("board-sight").hidden = true; }
  drawBoardClocks();
  drawBoardWorld();
  if (combat && !board.combat && !first) boardFlash("ROLL INITIATIVE", "red");
  const allDown = [...board.enemies.values()].length && [...board.enemies.values()].every(status => status === "down");
  if (!combat && board.combat && allDown) boardFlash("VICTORY", "gold");
  // The battle report: this fight's posts only, so the TV marks where the
  // fight began (the newest post when initiative was rolled). A TV opened
  // mid-fight never saw the start, so it shows no report for that fight.
  // The room only sends its newest 40 posts, so the TV keeps every post of
  // the fight as it arrives, and fills any gap from the session log.
  if (combat && !board.combat) {
    board.fightFrom = first ? null : Math.max(0, ...(state.actions ?? []).map(action => Number(action.id) || 0));
    board.fightLog = new Map();
    board.sightDue = first ? 0 : Date.now() + 3000; // the weather card, once the map has settled
    board.fightGap = false;
    board.fightTo = board.fightFrom;
  }
  if (board.fightFrom != null && board.fightLog) keepFightPosts(state.actions);
  // Where the fight ends: the room keeps the newest post when combat ended
  // (fightEnd, migration 0054), so a TV that missed the fight's last updates
  // still counts them and never a hit posted after. Without it (an older
  // server), the newest post the TV saw while the fight was still on.
  if (combat && board.fightFrom != null) board.fightTo = Math.max(board.fightTo ?? board.fightFrom, ...(state.actions ?? []).map(action => Number(action?.id) || 0));
  if (combat) board.fightRound = Number(combat.round) || 0;
  drawMomentum(combat, first);
  drawTagTeams(combat, first);
  drawNemesisEntrance(combat, first);
  if (!combat && board.combat && board.fightFrom != null) {
    const ended = Number(state.fightEnd);
    const to = Number.isFinite(ended) && state.fightEnd != null && ended >= board.fightFrom ? ended : board.fightTo ?? null;
    showFightReport(board.fightFrom, board.fightLog, board.fightRound, Boolean(allDown), Boolean(board.fightGap), to).catch(() => {});
  }
  // 💀 A boss (one the DM gave a walkout) or the last enemy going down plays
  // the finishing blow. Whoever was already down when the TV opened is noted.
  // The host holds the last frame of a won fight before ending it, so the TV
  // sees every enemy down.
  const now = Date.now();
  board.appliedAt = noteApplied(board.appliedAt ?? new Map(), state.actions ?? [], board.appliedAt ? now : 0);
  if (combat) {
    const foes = combat.enemies ?? [];
    if (!board.down || first || !board.combat) {
      board.down = new Set(newlyDown(foes, new Set()).map(enemy => enemy.id));
      board.blood = new Set(foes.filter(enemy => enemy?.status && enemy.status !== "ok").map(enemy => enemy.id));
    } else {
      const bosses = state.scenes.filter(scene => !sceneAudience(scene.text)).map(scene => parseBoss(sceneText(scene))?.name).filter(Boolean);
      for (const show of ended ? [] : bossBloodied(foes, board.blood, state.actions ?? [], bosses, board.appliedAt, now)) boardShow({ type: "hero", ...show });
      // A full assault the TV already flashed isn't called again on the card.
      const combos = tagTeams(currentFightPosts(), (state.party ?? []).map(member => member.name)).filter(combo => combo.id === board.assaultHold?.id);
      for (const show of ended ? [] : finishingBlows(foes, board.down, state.actions ?? [], bosses, board.appliedAt, now, combos)) { foldAssault(show); boardShow({ type: "hero", ...show }); }
      for (const enemy of newlyDown(foes, board.down)) board.down.add(enemy.id);
      for (const enemy of foes) if (enemy?.status && enemy.status !== "ok") board.blood.add(enemy.id);
    }
  } else {
    board.down = null;
    board.blood = null;
  }
  if (!combat) { board.fightFrom = null; board.fightLog = null; }
  boardFeats(first);
  boardCalls(first);
  board.combat = Boolean(combat);
  let currentName = "";
  if (combat) {
    const order = combatOrder(combat, state.party);
    const current = order.find(entry => entry.key === combat.turn);
    currentName = current?.kind === "pc" ? current.name : "";
    $("board-round").textContent = "ROUND " + combat.round;
    // The name as the track shows it ("Logan", not "Logan Ninefingers's").
    const called = current && shortName(current.name, current.kind === "enemy");
    const onHold = heldNow();
    $("board-turn").textContent = onHold ? "⏸️ Fight paused" : current ? called + (current.kind === "enemy" ? " acts" : /s$/i.test(called) ? "' turn" : "'s turn") : "Roll initiative";
    $("board-turn").className = "board-turn" + (current?.kind === "enemy" ? " is-enemy" : "");
    renderInto($("board-track"), order.map(entry => {
      const chip = document.createElement("div");
      chip.className = "track-chip is-" + entry.kind + " is-" + (entry.status ?? "pc") + (entry.key === combat.turn ? " is-turn" : "");
      chip.append(element("b", "", entry.initiative ?? "–"), element("span", "", shortName(entry.name, entry.kind === "enemy")));
      if (entry.kind === "enemy") chip.append(element("em", "", STATUS_TEXT[entry.status] ?? ""));
      return chip;
    }));
    // Keep the one acting in view when the order is wider than the screen.
    // Centred, so a phone-width track shows who's before and after.
    const track = $("board-track");
    const live = track.querySelector(".is-turn");
    if (live) track.scrollLeft = Math.max(0, live.offsetLeft - track.offsetLeft - (track.clientWidth - live.offsetWidth) / 2);
    for (const entry of order.filter(entry => entry.kind === "enemy")) {
      const was = board.enemies.get(entry.key);
      if (!first && was && was !== "down" && entry.status === "down") boardFlash(entry.name.toUpperCase() + " FALLS", "red");
      else if (!first && was === "ok" && entry.status === "bloodied") boardFlash(entry.name.toUpperCase() + " IS BLOODIED", "dark");
      board.enemies.set(entry.key, entry.status);
    }
  } else if (!board.combat) board.enemies.clear();

  // The party as portraits: an HP ring, AC, rage; the one acting glows.
  const party = state.party.map((member, index) => {
    const record = state.hp?.[member.name];
    const health = partyHpStatus(record);
    const was = board.hp.get(member.name);
    if (!first && record && record.hp <= 0 && was > 0) boardFlash(member.name.replace(/^The /, "").toUpperCase() + " IS DOWN", "red");
    else if (!first && combat && record?.max && was > record.max / 2 && record.hp > 0 && record.hp <= record.max / 2) boardFlash(member.name.replace(/^The /, "").toUpperCase() + " IS BLOODIED", "dark");
    if (record) board.hp.set(member.name, record.hp);
    const item = document.createElement("li");
    const away = isSittingOut(combat, index); // not in this fight (elsewhere in the story)
    item.className = "party-hero is-" + health + (member.name === currentName ? " is-turn" : "") + (state.resources?.[member.name]?.raging ? " is-raging" : "") + (away ? " is-out" : "");
    const share = record?.max ? Math.max(0, Math.min(100, Math.round(record.hp / record.max * 100))) : 0;
    const ring = document.createElement("div");
    ring.className = "party-hero-ring";
    ring.style.setProperty("--hp", share + "%");
    // Dot's class crest, or the initials if it can't load.
    const crest = document.createElement("img");
    crest.alt = "";
    crest.src = "art/crests/" + crestFor(member) + ".svg";
    crest.onerror = () => crest.replaceWith(element("span", "", initials(member.name)));
    ring.append(crest);
    const ac = partyAc(index);
    const info = document.createElement("div");
    info.className = "party-hero-info";
    info.append(element("strong", "", shortName(member.name)),
      element("span", "", (record ? (health === "down" ? "DOWN" : record.hp + " / " + record.max + (record.temp ? " +" + record.temp : "")) : "HP —") + (ac ? " · AC " + ac.text : "") + (state.resources?.[member.name]?.raging ? " · 😤" : "")));
    if (away) info.append(element("em", "", "not in this fight"));
    item.append(ring, info);
    return item;
  });
  renderInto($("board-party"), party);
  // ⚔️ Roll call: a hero whose phone joins plays their entrance (out of a
  // fight). Whoever is already here when the TV opens is only noted.
  const hereNow = Array.isArray(state.here) ? state.here : [];
  if (!board.here || first) board.here = new Set(rollCallNew(new Set(), hereNow, state.party.length));
  else for (const index of rollCallNew(board.here, hereNow, state.party.length)) {
    board.here.add(index);
    const entrance = (!combat || heldNow()) && !ended ? heroEntrance(state.party[index], { title: $("table-title").textContent, hall: journal?.hall }) : null;
    if (entrance) boardShow({ type: "hero", ...entrance });
  }
  board.dying = ended ? [] : dyingNow(state.party, state.hp, deathCounts());
  drawDying(board.dying);
  board.deathCounts = deathCounts();
}

function enterRoom() {
  $("tabbar").hidden = false;
  $("copy").hidden = false;
  $("dice-fab").hidden = false;
  $("help").hidden = boardMode;
  $("home").hidden = boardMode;
  // Anyone at the table can put the TV board on a big screen: it only shows
  // what every player already sees, and never acts as the DM.
  $("tv").href = "?room=" + room + "&board=1";
  $("tv").hidden = boardMode;
  if (!boardMode) setTimeout(maybeWelcome, 600);
  document.body.classList.add("in-table");
  showTab(storage.get(TAB_KEY) ?? "scene");
  $("table-code").textContent = " · " + tableLabel(room).toUpperCase() + (tableKind() ? " · " + tableKind() : "");
  $("lobby").hidden = true;
  $("table").hidden = boardMode;
  $("board").hidden = !boardMode;
  if (boardMode) {
    document.body.classList.add("board-mode");
    for (const id of ["tabbar", "dice-fab", "copy", "help", "tv"]) $(id).hidden = true;
    // The one way out: back to this table's normal view.
    $("board-exit").href = "?room=" + room;
    $("board-exit").hidden = false;
    $("board-voice").hidden = !("speechSynthesis" in window);
    $("board-sound").hidden = !(window.AudioContext || window.webkitAudioContext);
    $("board-music").hidden = $("board-sound").hidden;
    drawBoardVoice();
    drawBoardSound();
    drawBoardMusic();
  }
  setHost(false);
  showCachedRoom();
  sync();
  poll ??= setInterval(() => sync("tick"), 1500);
}

// ── Lobby and sign-in (hosted mode uses the UFC app's email-code login) ──
let pendingEmail = "";
let myRoomCount = 0;
function tableLink(code, text, { tag = "", note = "", action = null } = {}) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = "?room=" + code;
  link.textContent = text;
  if (tag) {
    const label = document.createElement("span");
    label.className = "tag";
    label.textContent = tag;
    link.append(label);
  }
  if (note) {
    const small = document.createElement("small");
    small.textContent = note;
    link.append(small);
  }
  item.append(link);
  if (action) {
    item.classList.add("with-action");
    const button = document.createElement("button");
    button.type = "button";
    button.className = action.className ?? "quiet";
    button.textContent = action.text;
    button.setAttribute("aria-label", action.label);
    button.onclick = () => action.onclick(button);
    item.append(button);
  }
  return item;
}
const shortTime = ms => new Date(ms).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });

// ── Managing your tables from the home screen ──
// A DM deletes tables they started (a finished test, a practice run) without
// opening each one; a real table can save its session to the history first,
// as ending it from inside does.
// practice: true, false, or null when unknown (the hosted list before
// migration 0014): unknown never offers the history save, so a test table's
// updates can't land in the campaign.
async function deleteTable(code, practice) {
  if (practice !== false) {
    await backend.closeRoom(code);
  } else {
    const save = Boolean(backend.endTable)
      && window.confirm("Add this table's updates to the campaign history first, so Claude remembers them? (Cancel deletes without saving.)");
    if (backend.endTable) await backend.endTable(code, save);
    else await backend.closeRoom(code);
  }
  storage.remove("practice:" + code);
  storage.remove("fresh:" + code);
  storage.set(RECENT_KEY, JSON.stringify(recentTables().filter(entry => entry.code !== code)));
}
function drawMyRooms(found) {
  // Practice status from the server, else this phone's marker, else unknown.
  const rooms = found.map(entry => ({ ...entry,
    practice: typeof entry.practice === "boolean" ? entry.practice : storage.get("practice:" + entry.code) === "1" ? true : null,
    fresh: entry.fresh === true || storage.get("fresh:" + entry.code) === "1" }));
  $("my-rooms").hidden = !rooms.length;
  // Your own tables are listed here, not again under "Tables you joined".
  const mine = new Set(rooms.map(entry => entry.code));
  for (const item of [...$("recent-room-list").children]) {
    if (mine.has(item.querySelector("a")?.getAttribute("href")?.slice(6))) item.remove();
  }
  $("recent-rooms").hidden = !$("recent-room-list").children.length;
  $("my-room-list").replaceChildren(...rooms.map(({ code, created, active, practice, fresh, keep }) =>
    tableLink(code, tableLabel(code), {
      tag: [fresh ? "NEW GAME" : practice ? "PRACTICE" : "", keep ? "KEPT OPEN" : ""].filter(Boolean).join(" · "),
      note: "Started " + shortTime(created) + (active && active - created > 60000 ? " · last used " + shortTime(active) : ""),
      action: {
        text: "Delete",
        className: "danger-soft",
        label: "Delete " + tableLabel(code),
        onclick: async button => {
          if (!window.confirm(fresh ? "Delete this game for everyone? Its story, HP and journal are deleted. Your campaign isn't affected."
            : practice ? "Delete this practice table? Nothing from it is saved."
            : "Delete " + tableLabel(code) + " for everyone? Its updates and player entries are removed"
              + (practice === null ? " without saving them to the campaign history (to save them, open the table and end it there)." : "."))) return;
          button.disabled = true;
          try {
            await deleteTable(code, practice);
            $("my-rooms-status").textContent = tableLabel(code) + " deleted.";
            showLobby();
          } catch (error) {
            button.disabled = false;
            $("my-rooms-status").textContent = error.message;
          }
        }
      }
    })));
  // New games are kept: only practice tables go in the bulk delete.
  const practiceRooms = rooms.filter(entry => entry.practice === true && !entry.fresh);
  $("delete-practice").hidden = practiceRooms.length < 2;
  $("delete-practice").textContent = "Delete all " + practiceRooms.length + " practice tables";
  $("delete-practice").onclick = async () => {
    if (!window.confirm("Delete all " + practiceRooms.length + " practice tables? Nothing from them is saved.")) return;
    $("delete-practice").disabled = true;
    const results = await Promise.allSettled(practiceRooms.map(entry => deleteTable(entry.code, true)));
    $("delete-practice").disabled = false;
    const failed = results.filter(result => result.status === "rejected").length;
    $("my-rooms-status").textContent = failed ? failed + " couldn't be deleted. Try again." : "Practice tables deleted.";
    showLobby();
  };
}
$("join-form").onsubmit = event => {
  event.preventDefault();
  const value = $("join-link").value.trim();
  const code = (value.match(/room=([a-f0-9]{24})/i) ?? value.match(/^([a-f0-9]{24})$/i))?.[1];
  if (!code) {
    $("lobby-status").textContent = "That doesn't look like a table link. Ask the DM to tap Share player link.";
    return;
  }
  location.href = "?room=" + code.toLowerCase();
};
async function showLobby(message = "") {
  $("lobby").hidden = false;
  $("table").hidden = true;
  $("board").hidden = true;
  document.body.classList.remove("board-mode");
  $("board-exit").hidden = true;
  $("lobby-status").textContent = message;
  const user = backend.user();
  $("signin").hidden = !backend.hosted || Boolean(user);
  $("account").hidden = backend.hosted && !user;
  $("account-cards").hidden = $("account").hidden;
  $("tabbar").hidden = true;
  $("copy").hidden = true;
  $("dice-fab").hidden = true;
  $("help").hidden = true;
  $("home").hidden = true;
  $("tv").hidden = true;
  document.body.classList.remove("in-table");
  $("account-line").hidden = !backend.hosted;
  $("join").hidden = !room;
  $("joining-note").hidden = !room;
  const recent = recentTables();
  $("recent-rooms").hidden = !recent.length;
  // Players can tidy their own list (this only forgets it on this phone).
  $("recent-room-list").replaceChildren(...recent.map(({ code, at }) => tableLink(code, tableLabel(code), {
    note: "Joined " + new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    action: {
      text: "Remove",
      label: "Remove " + tableLabel(code) + " from this list",
      onclick: () => {
        storage.set(RECENT_KEY, JSON.stringify(recentTables().filter(entry => entry.code !== code)));
        showLobby();
      }
    }
  })));
  if (backend.hosted && !user) return;
  if (user) $("account-email").textContent = user.email;
  try {
    const rooms = await backend.myRooms();
    myRoomCount = rooms.length;
    if (backend.canStartTables) {
      const canStart = await backend.canStartTables().catch(() => true);
      for (const id of ["create", "create-practice", "create-new", "start-note"]) $(id).hidden = !canStart;
      if (!canStart) $("new-game").hidden = true;
      $("not-dm").hidden = canStart;
    }
    drawMyRooms(rooms);
  } catch (error) {
    if (error.status === 401) showLobby("Sign in again to continue.");
  }
}

$("email-form").onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  const email = $("email").value.trim().toLowerCase();
  button.disabled = true;
  $("lobby-status").textContent = "";
  try {
    await backend.sendCode(email);
    pendingEmail = email;
    $("code-email").textContent = email;
    $("email-form").hidden = true;
    $("code-form").hidden = false;
    $("code").value = "";
    $("code").focus();
  } catch (error) {
    $("lobby-status").textContent = error.status === 429
      ? "Too many codes requested. Wait a minute and try again."
      : "Couldn't send the code. Check the email address and try again.";
  } finally {
    button.disabled = false;
  }
};
$("code-form").onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  try {
    await backend.verifyCode(pendingEmail, $("code").value.replace(/\s/g, ""));
    $("code-form").hidden = true;
    $("email-form").hidden = false;
    if (room) enterRoom();
    else showLobby();
  } catch {
    $("lobby-status").textContent = "Wrong or expired code. Try again, or request a new one.";
  } finally {
    button.disabled = false;
  }
};
$("code-back").onclick = () => {
  $("code-form").hidden = true;
  $("email-form").hidden = false;
  $("lobby-status").textContent = "";
};
$("signout").onclick = async () => {
  await backend.signOut();
  showLobby();
};
$("join").onclick = () => enterRoom();
function isPractice() {
  return state?.practice === true || storage.get("practice:" + room) === "1" || Boolean(state?.scenes[0]?.text.startsWith(PRACTICE_MARK)) || isNewGame();
}
// A New game: its own story and party, kept apart from the campaign like a
// practice table (its own HP, slots and journal; nothing to the history), and
// Claude reads no campaign history for it.
function isNewGame() {
  return state?.fresh === true || storage.get("fresh:" + room) === "1" || Boolean(state?.scenes[0]?.text.startsWith(NEW_GAME_MARK));
}
const tableKind = () => isNewGame() ? "NEW GAME" : isPractice() ? "PRACTICE" : "";
$("create-practice").onclick = async () => {
  $("create-practice").disabled = true;
  try {
    const code = await backend.createRoom(starterParty,
      PRACTICE_MARK + ": test freely. Nothing from this table is added to the campaign history.\n\n" + starterRecap);
    storage.set("practice:" + code, "1");
    location.href = "?room=" + code;
  } catch (error) {
    $("lobby-status").textContent = error.message;
    $("create-practice").disabled = false;
    if (error.status === 401) showLobby("Sign in again to continue.");
  }
};
// ── New game: a fresh story, its party picked from the campaign's characters
// and the five ready-made heroes ──
const NEW_GAME_MAX = 8;
const sheetOf = ({ name, role, moves }) => ({ name, role: role ?? "", moves: moves ?? "" });
function drawPick(container, members, onChange) {
  container.replaceChildren(...members.map(member => {
    const label = document.createElement("label");
    label.className = "pick";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = member.name;
    box.onchange = onChange;
    const text = document.createElement("span");
    const name = document.createElement("b");
    name.textContent = member.name;
    const role = document.createElement("small");
    role.textContent = member.role;
    text.append(name, role);
    label.append(box, text);
    return label;
  }));
}
let newGamePool = [];
function countNewGame() {
  const boxes = [...document.querySelectorAll("#new-game input[type=checkbox]")];
  const picked = boxes.filter(box => box.checked).length;
  for (const box of boxes) box.disabled = !box.checked && picked >= NEW_GAME_MAX;
  $("new-game-start").disabled = !picked;
  $("new-game-count").textContent = !picked ? "Pick who's playing: one to eight characters."
    : picked + " picked" + (picked >= NEW_GAME_MAX ? " (the most a table holds)." : ".");
}
$("create-new").onclick = async () => {
  $("create-new").disabled = true;
  // The campaign's characters as they are now (loot and edits from the last
  // campaign table), else the built-in roster; the heroes come with them.
  const party = (await lastCampaignParty()) ?? starterParty.map(sheetOf);
  const names = new Set(party.map(member => member.name));
  newGamePool = [...party, ...heroes.map(sheetOf).filter(hero => !names.has(hero.name))];
  drawPick($("new-game-party"), party, countNewGame);
  drawPick($("new-game-heroes"), newGamePool.slice(party.length), countNewGame);
  countNewGame();
  $("create-new").disabled = false;
  $("create-new").hidden = true;
  $("new-game").hidden = false;
  $("new-game").scrollIntoView({ behavior: "smooth", block: "start" });
};
$("new-game-cancel").onclick = () => {
  $("new-game").hidden = true;
  $("create-new").hidden = false;
};
$("new-game-start").onclick = async () => {
  const picked = new Set([...document.querySelectorAll("#new-game input:checked")].map(box => box.value));
  const party = newGamePool.filter(member => picked.has(member.name)).map(sheetOf);
  if (!party.length) return;
  $("new-game-start").disabled = true;
  try {
    const code = await backend.createRoom(party, newGameOpening);
    storage.set("practice:" + code, "1");
    storage.set("fresh:" + code, "1");
    location.href = "?room=" + code;
  } catch (error) {
    $("new-game-count").textContent = error.message;
    $("new-game-start").disabled = false;
    if (error.status === 401) showLobby("Sign in again to continue.");
  }
};
// A campaign table's sheets (what the party found, any edits) carry to the
// next campaign table. The newest open campaign table on the server is read
// first; this phone also keeps a copy once the server has confirmed the table
// isn't a practice table (its flag can arrive after the first load), for when
// that table has closed. Hosted only: the local server seeds its own roster.
const CAMPAIGN_PARTY = "dnd-campaign-party";
const sheetsOnly = party => Array.isArray(party) && party.length && party.length <= 8 && party.every(member => member && typeof member.name === "string" && member.name.trim())
  ? party.map(({ name, role, moves }) => ({ name, role: role ?? "", moves: moves ?? "" })) : null;
let campaignChecked = false;
function keepCampaignParty() {
  if (!backend.hosted || !backend.myRooms || !state) return;
  if (storage.get("campaign:" + room) === "1") {
    const party = sheetsOnly(state.party);
    if (party) storage.set(CAMPAIGN_PARTY, JSON.stringify(party));
    return;
  }
  if (campaignChecked) return;
  campaignChecked = true;
  backend.myRooms().then(rooms => {
    const entry = rooms.find(item => item.code === room);
    if (!entry || entry.practice) return;
    storage.set("campaign:" + room, "1");
    keepCampaignParty();
  }).catch(() => { campaignChecked = false; });
}
async function lastCampaignParty() {
  if (!backend.hosted) return null;
  try {
    const open = (await backend.myRooms()).find(entry => !entry.practice);
    const party = open ? sheetsOnly((await backend.room(open.code)).party) : null;
    if (party) return party;
  } catch {}
  return sheetsOnly(readJson(CAMPAIGN_PARTY, null));
}
$("create").onclick = async () => {
  const warning = myRoomCount
    ? "You already have an open table. Start another one? Players on your current table won't see it."
    : "Start a new table as the DM? Players should open the DM's link instead.";
  if (!window.confirm(warning)) return;
  $("create").disabled = true;
  try {
    // Carry the last campaign table's sheets (what they found, any edits), or start from the built-in roster.
    const carried = await lastCampaignParty();
    const party = carried && window.confirm("Start with the character sheets from your last campaign table (loot and edits included)?\n\nCancel starts from the built-in roster.") ? carried : starterParty;
    const code = await backend.createRoom(party, starterRecap);
    location.href = "?room=" + code;
  } catch (error) {
    $("lobby-status").textContent = error.message;
    $("create").disabled = false;
    if (error.status === 401) showLobby("Sign in again to continue.");
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (listening) {
      resumeOnReturn = true;
      stopMic();
      $("mic-status").textContent = "Listening paused while the screen was off or another app was open.";
    }
    return;
  }
  returnToTable();
  keepAwake();
  if (resumeOnReturn && !ended) {
    resumeOnReturn = false;
    startMic();
  }
});
window.addEventListener("pageshow", returnToTable);
// Back on this tab: catch up, and pick up encounter changes the DM made on
// another device before this one saves over them.
function returnToTable() {
  sync(true);
  if (isHost && encounterLoaded) loadCloudEncounter();
}
// Back in the browser from another app, or the network came back: refresh now.
window.addEventListener("focus", () => { if (!document.hidden) sync(true); });
window.addEventListener("online", () => { syncFails = 0; sync(true); });
// No network at all: say so at once rather than after a refresh times out.
window.addEventListener("offline", () => {
  if (!room || ended) return;
  $("connection").textContent = "OFFLINE"; $("connection").classList.remove("is-role");
  rejoining = true;
});

// Back to the home screen (your tables, join by link). The table stays open;
// "Tables you joined" (or your DM list) gets you straight back in.
$("home").onclick = () => {
  if (listening && !window.confirm("Stop listening and go back to your tables?")) return;
  if (room) rememberTable(room);
  location.href = "./";
};



// ── Claude for the DM: enemies from a description, and the DM assistant ──
// Host only; nothing is sent until the DM taps. TABLE STATE gives Claude the
// fight as the DM sees it (real enemy HP included: only the DM reads it).
function dmTableState() {
  const lines = [];
  const combat = state?.combat;
  if (combat) {
    lines.push(fightTurnLine(combat, liveOrder()));
  } else lines.push("No fight right now.");
  for (const [index, member] of (state?.party ?? []).entries()) {
    const record = state.hp?.[member.name];
    const away = isSittingOut(combat, index) ? " (not in this fight)" : "";
    lines.push(member.name + ": " + (record ? record.hp + "/" + record.max + " HP" : "HP not set") + (readRes(index).raging ? ", raging" : "") + away);
  }
  for (const enemy of enemies) {
    lines.push(enemy.name + ": " + enemy.hp + "/" + enemy.maxHp + " HP, AC " + enemy.ac + (enemy.conditions?.length ? ", " + enemy.conditions.join(", ") : ""));
  }
  return lines.join("\n").slice(0, 3000);
}

function statBlockCard(enemy, onAdd, onSave) {
  const card = document.createElement("article");
  card.className = "claude-enemy";
  const attacks = enemy.attacks.map(([name, hit, damage, rider]) => name + " " + (hit >= 0 ? "+" : "") + hit + " · " + damage + (rider ? " (" + riderText(rider) + ")" : "")).join("; ");
  card.append(element("strong", "", enemy.name + " × " + enemy.count),
    element("p", "fineprint", "CR " + (enemy.cr || "?") + " · AC " + enemy.ac + " · HP " + enemy.hp + " · " + enemy.speed + " ft · init " + (enemy.init >= 0 ? "+" : "") + enemy.init),
    element("p", "fineprint", attacks || "No attacks"),
    element("p", "", enemy.abilities));
  const row = document.createElement("div");
  row.className = "action-row";
  const add = document.createElement("button");
  add.type = "button";
  add.className = "cta";
  add.textContent = "Add " + enemy.count;
  add.onclick = () => { onAdd(); add.disabled = true; add.textContent = "Added"; };
  const save = document.createElement("button");
  save.type = "button";
  save.className = "quiet";
  save.textContent = "Save as my template";
  save.onclick = () => { onSave(); save.disabled = true; save.textContent = "Saved"; };
  row.append(add, save);
  card.append(row);
  return card;
}

$("claude-enemy-form").onsubmit = async event => {
  event.preventDefault();
  const prompt = $("claude-enemy-text").value.trim();
  if (!prompt) { $("claude-enemy-status").textContent = "Describe the enemies you want."; return; }
  const button = event.submitter;
  button.disabled = true;
  $("claude-enemy-status").textContent = "Claude is building them…";
  try {
    const { enemies: built, note } = await backend.dmAsk(room, "enemies", prompt, dmTableState());
    const addOne = template => {
      const { count, ...stats } = template;
      const added = joinFight(createEnemies(stats, count, undefined, enemies));
      enemies = [...enemies, ...added];
      saveEncounter();
      drawEncounter();
      $("claude-enemy-status").textContent = "Added " + added.length + " × " + stats.name + " (HP " + added.map(enemy => enemy.maxHp).join(", ") + ").";
    };
    const saveOne = template => {
      const { count, ...stats } = template;
      storage.set(TEMPLATE_KEY, JSON.stringify([stats, ...savedTemplates().filter(saved => saved.name !== stats.name)].slice(0, 30)));
      drawTemplateOptions();
    };
    const cards = built.map(template => statBlockCard(template, () => addOne(template), () => saveOne(template)));
    if (built.length > 1) {
      const all = document.createElement("button");
      all.type = "button";
      all.className = "secondary";
      all.textContent = "Add them all";
      all.onclick = () => { for (const card of cards) card.querySelector("button.cta:not(:disabled)")?.click(); all.disabled = true; };
      cards.push(all);
    }
    $("claude-enemy-list").replaceChildren(...(note ? [element("p", "callout gold", note)] : []), ...cards);
    $("claude-enemy-status").textContent = "Check them over, then add.";
  } catch (error) {
    $("claude-enemy-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};

const DM_PRESETS = [
  ["🌀 A twist", "Give me a twist that fits where the story is right now."],
  ["🎭 An NPC", "Give me an NPC the party could meet next: name, look, voice, and what they want."],
  ["🏛️ Describe it", "Describe this place or moment vividly, in a few sentences I can read out."],
  ["⚔️ Enemy tactics", "What would the enemies do on their next turns, given the table state?"],
  ["🧭 Stuck?", "The players seem stuck. Give me hints I can drop without handing them the answer."]
];
$("dm-ask-presets").replaceChildren(...DM_PRESETS.map(([label, text]) => {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "chip quiet";
  chip.textContent = label;
  chip.onclick = () => { $("dm-ask-text").value = text; $("dm-ask-text").focus(); };
  return chip;
}));
$("dm-ask-form").onsubmit = async event => {
  event.preventDefault();
  const prompt = $("dm-ask-text").value.trim();
  if (!prompt) { $("dm-ask-status").textContent = "Ask something, or tap an idea above."; return; }
  const button = event.submitter;
  button.disabled = true;
  $("dm-ask-status").textContent = "Claude is thinking…";
  try {
    const { answer, ideas } = await backend.dmAsk(room, "dm", prompt, dmTableState());
    const items = ideas.map(idea => {
      const item = document.createElement("div");
      item.className = "dm-idea";
      item.append(element("strong", "", idea.title), element("p", "", idea.detail));
      if (idea.line) {
        item.append(element("blockquote", "", idea.line));
        const use = document.createElement("button");
        use.type = "button";
        use.className = "quiet";
        use.textContent = "Add to my update";
        use.onclick = () => { setDraft([$("draft").value.trim(), idea.line].filter(Boolean).join("\n\n")); use.textContent = "Added to your update"; use.disabled = true; };
        item.append(use);
      }
      return item;
    });
    $("dm-ask-out").replaceChildren(...(answer ? [element("p", "", answer)] : []), ...items);
    $("dm-ask-out").hidden = false;
    $("dm-ask-status").textContent = "";
  } catch (error) {
    $("dm-ask-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};


// ── AI DM: Claude as the DM. The host switches it on per table (on by
// default at a practice table). Each DM turn's narration, roll requests and
// fight go out through the same paths as the host's own update, "Ask for a
// roll" and encounter tools; its note to the host stays on this phone, as do
// the adventure notes. With the autopilot on, this phone takes a DM turn once
// everyone at the table has acted, and runs fights with the encounter tools.
const AI_DM_NOTES = () => "dnd-aidm-notes:" + room;
const AI_DM_ON = () => "dnd-aidm-on:" + room;
const AI_DM_AUTO = () => "dnd-aidm-auto:" + room;
const AI_DM_MARK = () => "dnd-aidm-mark:" + room; // the last DM turn: { after, at, asked, round }
const AI_DM_LAST = () => "dnd-aidm-last:" + room; // what the last DM turn posted, for Undo
const AI_DM_DIFFICULTY = () => "dnd-aidm-difficulty:" + room; // per table, on the host's phone
const aiDmDifficulty = () => (storage.get(AI_DM_DIFFICULTY()) in AI_DM_DIFFICULTIES ? storage.get(AI_DM_DIFFICULTY()) : "medium");
const AI_DM_NARRATE = "dnd-aidm-narrate"; // fight narration: attacks between updates (0: rounds and big moments only)
const aiDmNarrateEvery = () => { const value = storage.get(AI_DM_NARRATE); return value === null || !/^\d$/.test(value) ? 3 : Number(value); };
const AI_DM_PACE = "dnd-aidm-pace"; // the autopilot's pace, for every table on this phone
const aiDmPace = () => (storage.get(AI_DM_PACE) in AI_DM_PACES ? storage.get(AI_DM_PACE) : "quick");
let aiDmNotesLoaded = false;
let aiDmBusy = false;
let aiDmNextStep = 0;
let aiDmAwait = null;
// How long a refused DM turn waits for the request that took it: until that
// request can no longer land. The server lets a DM turn's Claude call run 90
// seconds and the phone that sent it gives up after TIMEOUTS.claude (120), so
// retaking the turn sooner could buy it twice.
const AI_DM_AWAIT = 125000;
let aiDmLastTurn = null; // the fight turn the autopilot last saw, to catch a player's turn ending // after another screen took a turn: { scene: the newest update then, until }
let aiDmFightSeen = 0;
// The enemy turn the autopilot already ran ("en:<id>@<round>"), kept on this
// phone so a reload doesn't run the same enemy's attacks twice.
const AI_DM_ENEMY = () => "dnd-aidm-enemy:" + room;
const aiDmSeen = new Map(); // action id → when this phone first saw it

// ── The autopilot's state, kept with the table (hosted, migration 0034) ──
// The switches, the adventure notes and the mark (the last DM turn) are saved
// in the database, with this phone's storage as a cache the code reads, so
// any of the host's screens (or the server) picks up where another left off.
// One driver at a time, and it's the server wherever the server autopilot is
// set up (migration 0037): an open, visible host screen running the autopilot
// asks for the lease every few seconds but only watches, and gets a 30-second
// lease (renewed while it stays in view) only as a fallback, when the server
// isn't set up or hasn't picked the table up in a minute. A screen that locks
// or goes to the background lets it lapse. Locally (no database) this screen
// always drives.
// Each page load is its own screen (never copied from session storage: a
// duplicated tab inherits that, and two tabs sharing one id would both hold
// the lease). A page that unloads lets its lease go.
const AP_SCREEN = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
let apMissing = false; // the database has no autopilot functions yet
let apSkew = 0; // the server's clock minus this phone's
let apHeld = false; // this screen holds the lease
let apLease = null; // who holds it ("screen:…", "server"), if anyone
let apWatching = false; // the server drives: this screen only watches (migration 0037)
let apBeatAt = 0;
let apBeating = false;
let apPushed = false; // this phone's own settings have been offered to the table once
let apLogSeen = 0; // the newest server log line shown here (server clock)
let apUsed = null; // what the fight has used up, as the table keeps it (memory.used)
let apUsedChain = Promise.resolve(); // saves of it, one after another
let apUsedSaving = 0; // saves in flight
let apUsedSavedAt = 0; // when the last one finished: a beat sent before then is older
const apShared = () => Boolean(backend.autopilotBeat) && isHost && !apMissing;
// What this fight has used up (Shield, reactions, legendary and lair actions,
// the last turn seen, reactions still being chosen), kept with the table and
// shared with the server's autopilot, so a hand-over in either direction
// repeats nothing and drops nothing. Null outside a fight.
const usedRoom = () => ({ combat: state?.combat, party: state?.party ?? [], actions: state?.actions ?? [] });
const usedNow = () => state?.combat ? fightUsed({ used: apUsed }, usedRoom()) : null;
// A change to it from this screen: kept here at once, saved with the table
// while this screen drives (the database refuses it while the server does).
function usedSave(change) {
  if (!apShared() || !state?.combat || !backend.autopilotUsed) return;
  const next = change(usedNow());
  apUsed = next;
  apUsedSaving += 1;
  apUsedChain = apUsedChain.then(() => backend.autopilotUsed(room, AP_SCREEN, next)).catch(() => {})
    .finally(() => { apUsedSaving -= 1; apUsedSavedAt = Date.now(); });
}
const apDrives = () => !apShared() || apHeld;
// The server is running it (it holds the lease, or this screen was told to
// watch while it does, between its steps).
const apServerDrives = () => apLease === "server" || (apWatching && !String(apLease ?? "").startsWith("screen:"));
// The row from the database: its settings and mark go into this phone's cache.
function apApply(row, sentAt = 0) {
  if (!row) { apMissing = true; return; }
  apSkew = Number(row.now) ? Number(row.now) - Date.now() : apSkew;
  if ("held" in row) apHeld = Boolean(row.held);
  if ("watching" in row) apWatching = Boolean(row.watching);
  apLease = row.lease ?? null;
  // The fight's shared record, from a beat sent after this screen's own saves.
  if (sentAt && !apUsedSaving && sentAt > apUsedSavedAt && row.memory && typeof row.memory === "object") apUsed = row.memory.used ?? null;
  const settings = row.settings ?? {};
  if (!Object.keys(settings).length && !apPushed) {
    // A table with nothing saved yet: this phone's own choices become the table's.
    apPushed = true;
    const mine = apLocalSettings();
    if (Object.keys(mine).length) backend.autopilotSave(room, mine).then(apApply).catch(() => {});
    const mark = readJson(AI_DM_MARK(), null);
    if (mark && !row.mark) backend.autopilotMark(room, mark).catch(() => {});
    return;
  }
  apPushed = true;
  // Saved before the switch was always sent: the table learns it once.
  if (typeof settings.on !== "boolean" && aiDmAuto()) apSave({ on: aiDmEnabled() });
  const before = JSON.stringify(apLocalSettings());
  if (typeof settings.on === "boolean") storage.set(AI_DM_ON(), settings.on ? "1" : "0");
  if (typeof settings.auto === "boolean") storage.set(AI_DM_AUTO(), settings.auto ? "1" : "0");
  if (settings.pace in AI_DM_PACES) storage.set(AI_DM_PACE, settings.pace);
  if (settings.difficulty in AI_DM_DIFFICULTIES) storage.set(AI_DM_DIFFICULTY(), settings.difficulty);
  if (Number.isInteger(settings.narrate)) storage.set(AI_DM_NARRATE, String(settings.narrate));
  if (typeof settings.notes === "string" && document.activeElement !== $("ai-dm-notes") && !apNotesTimer) {
    storage.set(AI_DM_NOTES(), settings.notes);
    if (aiDmNotesLoaded && $("ai-dm-notes").value !== settings.notes) $("ai-dm-notes").value = settings.notes;
  }
  // A newer mark than this phone's (another screen, or the server, took a
  // turn): it's in the server's clock, so it's moved onto this phone's.
  if (row.mark && !apMarking) {
    const local = readJson(AI_DM_MARK(), null);
    const mark = { ...row.mark, at: Number(row.mark.at) - apSkew };
    if (!local || mark.at > Number(local.at ?? 0) + 1000 || Number(mark.after) > Number(local.after ?? 0)) storage.set(AI_DM_MARK(), JSON.stringify(mark));
  }
  if (JSON.stringify(apLocalSettings()) !== before && !$("ai-dm").hidden) drawAiDm(); // another screen changed a switch
  // What the server's autopilot did while no screen was driving, in this
  // screen's log (on opening: the last half hour of it).
  const lines = (Array.isArray(row.log) ? row.log : []).filter(line => Number(line?.at) > apLogSeen && typeof line.text === "string");
  const cutoff = apLogSeen || Number(row.now ?? Date.now()) - 1800000;
  for (const line of lines.filter(line => Number(line.at) > cutoff).reverse()) aiDmLog("🖥️ " + line.text, Number(line.at) - apSkew);
  apLogSeen = Math.max(apLogSeen, cutoff, ...lines.map(line => Number(line.at) || 0));
  drawAiDmShared();
}
function apLocalSettings() {
  const out = {};
  out.on = aiDmEnabled(); // unset means the table's default (on at a practice table): saved as it is, so the server knows
  if (storage.get(AI_DM_AUTO()) !== null) out.auto = storage.get(AI_DM_AUTO()) === "1";
  if (storage.get(AI_DM_PACE) in AI_DM_PACES) out.pace = storage.get(AI_DM_PACE);
  if (storage.get(AI_DM_DIFFICULTY()) in AI_DM_DIFFICULTIES) out.difficulty = storage.get(AI_DM_DIFFICULTY());
  if (/^\d$/.test(storage.get(AI_DM_NARRATE) ?? "")) out.narrate = Number(storage.get(AI_DM_NARRATE));
  if (storage.get(AI_DM_NOTES()) !== null) out.notes = storage.get(AI_DM_NOTES());
  return out;
}
// A setting changed on this screen: saved with the table.
function apSave(patch) {
  if (!apShared()) return;
  backend.autopilotSave(room, patch).then(apApply).catch(error => aiDmLog("Couldn't save that with the table: " + error.message));
}
let apNotesTimer = 0;
function apSaveNotes() {
  clearTimeout(apNotesTimer);
  apNotesTimer = setTimeout(() => { apNotesTimer = 0; apSave({ notes: $("ai-dm-notes").value }); }, 800);
}
let apMarking = 0; // mark writes in flight: a beat's older mark mustn't undo them
function apMark(mark) {
  if (!apShared()) return;
  apMarking += 1;
  backend.autopilotMark(room, mark).catch(() => {}).finally(() => { apMarking -= 1; });
}
// Every few seconds from the host's screen: renew (or ask for) the lease while
// this screen runs the autopilot and is in view; let it go otherwise. The
// answer also brings what other screens changed.
function apBeat(force = false) {
  if (!apShared() || apBeating || ended || !state) return;
  const drive = !document.hidden && aiDmAuto();
  const every = drive ? 5000 : 15000;
  if (!force && Date.now() - apBeatAt < every) return;
  apBeatAt = Date.now();
  apBeating = true;
  const sentAt = Date.now();
  backend.autopilotBeat(room, AP_SCREEN, drive, RULES)
    .then(row => {
      apApply(row, sentAt);
      // Hidden (or the autopilot switched off) while the beat was in flight:
      // the lease it was just granted goes straight back.
      const still = !document.hidden && aiDmAuto();
      if (!drive || !still) apHeld = false;
      if (drive && !still) setTimeout(() => apBeat(true), 0);
    })
    .catch(() => { apHeld = false; })
    .finally(() => { apBeating = false; });
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { apHeld = false; apBeat(true); } });
window.addEventListener("pagehide", () => {
  if (!apShared() || !aiDmAuto()) return;
  apHeld = false;
  backend.autopilotBeat(room, AP_SCREEN, false, RULES).catch(() => {});
});
// The card's note on where the autopilot is running.
function drawAiDmShared() {
  const note = $("ai-dm-driver");
  if (!note) return;
  const other = apShared() && aiDmAuto() && !apHeld && (apLease || apWatching);
  note.hidden = !other;
  if (other) note.textContent = apServerDrives() ? "The server is running the autopilot. This screen follows along." : "Another of your screens is running the autopilot right now.";
}
// The hosted room read doesn't say whether a table is a practice table, and
// its opening "PRACTICE TABLE" update drops out of the latest 30 on a long
// night. The host's own table list has the stored flag: ask it once.
let practiceChecked = false;
function checkPractice() {
  if (practiceChecked || !backend.myRooms) return;
  practiceChecked = true;
  backend.myRooms().then(rooms => {
    if (!rooms.find(entry => entry.code === room)?.practice) return;
    storage.set("practice:" + room, "1");
    setHost(isHost);
  }).catch(() => { practiceChecked = false; });
}
function aiDmEnabled() {
  const chosen = storage.get(AI_DM_ON());
  return chosen === null ? isPractice() : chosen === "1";
}
const aiDmAuto = () => aiDmEnabled() && storage.get(AI_DM_AUTO()) === "1";
function drawAiDm() {
  if ($("ai-dm").hidden) return;
  $("ai-dm-on").checked = aiDmEnabled();
  $("ai-dm-body").hidden = !aiDmEnabled();
  drawAiDmRulings();
  drawAlerts();
  $("ai-dm-follow").checked = storage.get(AI_DM_FOLLOW()) === "1";
  $("ai-dm-auto").checked = storage.get(AI_DM_AUTO()) === "1";
  $("ai-dm-pace").value = aiDmPace();
  $("ai-dm-difficulty").value = aiDmDifficulty();
  $("ai-dm-narrate").value = String(aiDmNarrateEvery());
  drawAiDmDifficulty();
  drawAiDmPace();
  drawAiDmShared();
  if (!aiDmNotesLoaded) {
    $("ai-dm-notes").value = storage.get(AI_DM_NOTES()) ?? "";
    aiDmNotesLoaded = true;
  }
}
$("ai-dm-on").onchange = () => {
  const on = $("ai-dm-on").checked;
  if (on && !isPractice() && !window.confirm("Let Claude run this table as the DM? It narrates and decides outcomes for everyone at the table. You can switch it off any time.")) {
    $("ai-dm-on").checked = false;
    return;
  }
  storage.set(AI_DM_ON(), on ? "1" : "0");
  apSave(on ? { on } : { on, auto: false });
  if (!on) {
    storage.set(AI_DM_AUTO(), "0");
    if (!listening) releaseScreen(); // the autopilot's wake lock goes with it
  }
  setHost(isHost); // the player tools come and go with it
  if (state) { drawRollAsks(); drawCombat(); }
};
$("ai-dm-auto").onchange = () => {
  storage.set(AI_DM_AUTO(), $("ai-dm-auto").checked ? "1" : "0");
  apSave({ auto: $("ai-dm-auto").checked });
  apBeat(true);
  // Starting the autopilot doesn't answer what came before: it waits for new posts.
  if ($("ai-dm-auto").checked && !readJson(AI_DM_MARK(), null)) aiDmMark([]);
  aiDmLog($("ai-dm-auto").checked ? (apShared() ? "Autopilot on. It runs on this screen while it's open; lock your phone or leave and the server takes over, fights included." : "Autopilot on. It runs on this screen, so keep this screen open (it stays awake while the autopilot is on).") : "Autopilot off.");
  if (!$("ai-dm-auto").checked && !listening) releaseScreen();
  if (!$("ai-dm-auto").checked && $("ai-dm-status").textContent.startsWith("Autopilot: ")) $("ai-dm-status").textContent = "";
};
const AI_DM_PACE_NOTES = {
  quick: "Quick: answers the rolls it asked for as soon as they're in, or goes after 3 posts or 30 seconds.",
  normal: "Normal: answers the rolls it asked for once they're in, or goes after 4 posts or a minute.",
  patient: "Patient: waits for everyone at the table to post (up to a minute and a half)."
};
function drawAiDmPace() {
  $("ai-dm-pace-note").textContent = AI_DM_PACE_NOTES[aiDmPace()];
}
const AI_DM_DIFFICULTY_NOTES = {
  easy: "Easy: checks around DC 8–12, smaller fights, enemies flee once hurt and spread their attacks.",
  medium: "Medium: checks around DC 10–15, fair fights, enemies pick targets at random.",
  hard: "Hard: checks around DC 13–18, tough fights with tactics; enemies focus the most wounded."
};
function drawAiDmDifficulty() {
  $("ai-dm-difficulty-note").textContent = AI_DM_DIFFICULTY_NOTES[aiDmDifficulty()];
}
$("ai-dm-narrate").onchange = () => {
  storage.set(AI_DM_NARRATE, $("ai-dm-narrate").value);
  apSave({ narrate: Number($("ai-dm-narrate").value) });
  aiDmLog("Fight narration: " + $("ai-dm-narrate").selectedOptions[0].textContent.toLowerCase() + ".");
};
$("ai-dm-difficulty").onchange = () => {
  storage.set(AI_DM_DIFFICULTY(), $("ai-dm-difficulty").value);
  apSave({ difficulty: $("ai-dm-difficulty").value });
  drawAiDmDifficulty();
  aiDmLog("Difficulty: " + $("ai-dm-difficulty").selectedOptions[0].textContent + ". It applies from the next DM turn.");
};
$("ai-dm-pace").onchange = () => {
  storage.set(AI_DM_PACE, $("ai-dm-pace").value);
  apSave({ pace: $("ai-dm-pace").value });
  drawAiDmPace();
  aiDmLog("Pace: " + $("ai-dm-pace").selectedOptions[0].textContent + ".");
};
$("ai-dm-notes").oninput = () => { storage.set(AI_DM_NOTES(), $("ai-dm-notes").value); apSaveNotes(); };
function aiDmLog(text, at = Date.now()) {
  const item = element("li", "", new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + " · " + text);
  $("ai-dm-log").prepend(item);
  while ($("ai-dm-log").children.length > 8) $("ai-dm-log").lastElementChild.remove();
  $("ai-dm-log").hidden = false;
}
// after: the newest post Claude saw. Posts that arrive while it's thinking
// stay new for the next turn; its own roll requests are told apart by text.
function aiDmMark(asked, after = maxActionId()) {
  const mark = { after, at: Date.now(), asked, round: state?.combat?.round ?? 0, down: downNow() };
  storage.set(AI_DM_MARK(), JSON.stringify(mark));
  apMark(mark);
}
// Who's at 0 HP right now (characters and enemies), so a fight narration
// knows who has dropped since the DM last spoke.
function downNow() {
  const party = (state?.party ?? []).filter((_, index) => hpRecord(index) && hpRecord(index).hp <= 0).map(member => member.name);
  return [...party, ...(state?.combat ? enemies.filter(enemy => enemy.hp <= 0).map(enemy => enemy.name) : [])];
}
// Claude's stat blocks join the encounter (as "Add" does for the enemy
// builder). A new fight starts clean: enemies already down are cleared first.
async function aiDmFight(fight) {
  if (!encounterLoaded) await loadCloudEncounter().catch(() => {});
  if (!state.combat) enemies = enemies.filter(enemy => enemy.hp > 0);
  else {
    fight = newFoes(enemies, fight, state.combat.round);
    if (!fight.enemies.length) return aiDmLog("The DM sent the same enemies again: none were added.");
  }
  const names = [];
  for (const template of fight.enemies) {
    const { count, ...stats } = template;
    const added = joinFight(createEnemies(stats, count, undefined, enemies));
    enemies = [...enemies, ...added];
    names.push(added.length + " × " + stats.name);
  }
  saveEncounter();
  drawEncounter();
  if (!state.combat) {
    aiDmLayout = fight.map ?? null;
    await toggleCombat();
    aiDmLayout = null;
  }
  aiDmLog("Fight: " + names.join(", ") + ". Players, roll initiative.");
}

// Lines the AI DM's own turn posts under a character (a roll request, a find):
// not the players acting, so they never make the autopilot take another turn.
// Inspiration ballots and uses ("⭐ ") aren't the story either.
const dmMadePost = action => /^(🎲 DM asks|🎒 found |🎬 |⭐ |📜 |🌀 Twist: |🍺 |🏕️ At camp: |🔮 calls )/u.test(String(action.text));

// Loot from a DM turn goes on each character's sheet as a 🎒 line (the
// host's normal sheet save), so Ask Claude and the AI DM know it's there, and
// a "🎒 found" line goes to the story. A sheet that's full keeps what it has
// and the host is told.
const LOOT_SHEET_CHARS = 5000;
async function aiDmLoot(loot, log = aiDmLog) {
  const party = state.party.map(({ name, role, moves }) => ({ name, role, moves }));
  const added = [];
  const full = [];
  for (const entry of loot) {
    const member = party.find(character => character.name === entry.character);
    if (!member) continue;
    // Coins go to the character's gold; anything else is an item line.
    const coins = coinAmount(entry.item);
    const next = coins ? setGold(member.moves, readInventory(member.moves).gold + coins)
      : [String(member.moves ?? "").trim(), "any | 🎒 " + entry.item + (entry.detail ? " — " + entry.detail : "")].filter(Boolean).join("\n");
    if (next.length > LOOT_SHEET_CHARS) { full.push(entry); continue; }
    member.moves = next;
    added.push(entry);
  }
  if (added.length) {
    try {
      await backend.saveParty(room, party);
      for (const entry of added) {
        const index = state.party.findIndex(character => character.name === entry.character);
        if (index >= 0 && backend.postAction) await backend.postAction(room, index, "🎒 found " + entry.item + (entry.detail ? ": " + entry.detail : "")).catch(() => {});
      }
      log("🎒 Loot added to sheets: " + added.map(entry => entry.item + " → " + entry.character.replace(/^The /, "")).join(" · ") + ". (A new campaign table can start from these sheets.)");
    } catch (error) {
      log("Couldn't add the loot to the sheets: " + error.message);
    }
  }
  if (full.length) log("No room on the sheet for: " + full.map(entry => entry.item + " (" + entry.character.replace(/^The /, "") + ")").join(", ") + ". Add it by hand if you like.");
}

// One DM turn. why: what started it (shown in the log); steer: the host's direction.
async function aiDmTurn(steer = "", why = "") {
  if (aiDmBusy) return false;
  aiDmBusy = true;
  // Characters who just joined: this turn brings them in.
  const joining = pendingArrivals().filter(entry => (state?.party ?? []).some(member => member.name === entry.name));
  if (joining.length) steer = arrivalSteer(joining, steer, Boolean(state?.combat));
  const button = $("ai-dm-form").querySelector("button[type=submit]");
  button.disabled = true;
  $("ai-dm-status").textContent = "The AI DM is reading the table (up to a minute)…";
  const seen = maxActionId(); // what Claude reads: posts up to here
  const lastScene = Math.max(0, ...(state?.scenes ?? []).map(scene => Number(scene.id) || 0));
  let answered = false; // Claude's turn came back: from here on, writes may have landed
  const asked = [];
  try {
    const prevMark = readJson(AI_DM_MARK(), null);
    const tauntReady = nemesisTauntReady(journal, state?.scenes ?? [], state?.combat ?? null);
    const twists = twistLines(state.actions ?? [], state.scenes ?? [], partyNames());
    const camp = state.combat ? "" : campLines(tavernLists().scenes, tavernLists().actions, partyNames());
    const favors = favorLines(state.actions ?? [], state.scenes ?? [], journal, partyNames(), prevMark?.after);
    const holds = strongholdUseLines(state.actions ?? [], state.scenes ?? [], journal, partyNames(), prevMark?.after);
    // In a fight the AI DM reads the battle map too (the journal gets less room).
    if (state.combat) await loadMap(true);
    const grid = state.combat ? mapLines({ tokens: visibleTokens(), terrain: mapTerrain, pieces: mapPiecesOf(state, enemies) }) : "";
    const table = [AI_DM_DIFFICULTIES[aiDmDifficulty()], state.combat ? "" : aiDmSpotlight(), dmTableState(), grid, camp, twists, favors, holds, journal ? journalLines(journal, grid ? 800 : 1500, tauntReady) : ""].filter(Boolean).join("\n");
    const turn = await backend.dmAsk(room, "run", steer, table.slice(0, 3000), $("ai-dm-notes").value);
    answered = true;
    turn.narration = tidyModelText(turn.narration) || turn.narration;
    // In a fight, the narration only calls on whoever's turn it is.
    const turnCall = fixTurnCall(turn.narration, state?.party ?? [], fightTurnNow(state, enemies));
    if (turnCall.called) {
      turn.narration = turnCall.narration;
      aiDmLog("The DM called on " + turnCall.called.replace(/^The /, "") + " out of turn; that line was left out.");
    }
    turn.hostNote = tidyModelText(turn.hostNote);
    await backend.postScene(room, turn.to.length ? addressScene(turn.narration, turn.to) : turn.narration);
    const taunt = tauntReady && turn.taunt && turn.journal?.nemesis?.beaten !== true ? nemesisTauntScene(journal?.nemesis, turn.taunt.to, turn.taunt.text) : "";
    if (taunt) {
      await backend.postScene(room, taunt).catch(() => null);
      aiDmLog("🦹 Whispered to " + turn.taunt.to.replace(/^The /, "") + ".");
    }
    const callOut = [];
    for (const roll of turn.rolls) {
      const index = (state?.party ?? []).findIndex(member => member.name === roll.character);
      const label = roll.character.replace(/^The /, "") + ": " + roll.roll + (roll.dc ? " (" + (roll.roll === "Attack roll" ? "AC " : "DC ") + roll.dc + ")" : "");
      if (index >= 0 && backend.postAction) {
        await backend.postAction(room, index, rollAskText(roll.roll, roll.dc ? { kind: roll.roll === "Attack roll" ? "AC" : "DC", value: roll.dc } : null));
        asked.push(roll.character);
      } else callOut.push(label);
    }
    $("ai-dm-out").replaceChildren(
      element("p", "", "Posted" + (turn.to.length ? " to " + turn.to.map(name => name.replace(/^The /, "")).join(", ") : " to everyone") + ": “" + turn.narration + "”"),
      ...(asked.length ? [element("p", "", "Asked for rolls: " + turn.rolls.filter(roll => asked.includes(roll.character)).map(roll => roll.character.replace(/^The /, "") + " · " + roll.roll + (roll.dc ? " " + roll.dc : "")).join(", "))] : []),
      ...(callOut.length ? [element("p", "", "Call out these rolls: " + callOut.join(" · "))] : []),
      ...(turn.loot?.length ? [element("p", "", "🎒 Loot: " + turn.loot.map(entry => entry.item + " → " + entry.character.replace(/^The /, "")).join(" · "))] : []),
      ...(turn.milestone ? [element("p", "", "🏆 Milestone: " + turn.milestone)] : []),
      ...(turn.hostNote ? [element("blockquote", "", "Only you see this: " + turn.hostNote)] : []));
    $("ai-dm-out").hidden = false;
    if (turn.loot?.length) await aiDmLoot(turn.loot);
    if (state?.combat && turn.battlemap) aiDmMapChanges(turn.battlemap);
    if (journal && (turn.journal?.quests?.length || turn.journal?.npcs?.length || turn.journal?.nemesis || turn.journal?.clocks?.length || turn.journal?.factions?.length || turn.journal?.places?.length)) {
      const merged = mergeJournal(journal, turn.journal);
      if (merged.changed) {
        await saveJournal(merged.journal);
        aiDmLog("📜 " + merged.changes.join(" · "));
      }
    }
    if (turn.milestone) aiDmLog("🏆 Milestone: " + turn.milestone + " A level-up is your call: ⬆️ Level up in Edit character sheets.");
    if (turn.combat.start) await aiDmFight(turn.combat);
    if (turn.combat.end && state.combat) {
      await toggleCombat();
      aiDmLog("The enemies gave up: fight over.");
    }
    $("ai-dm-steer").value = "";
    if (joining.length) keepArrivals(pendingArrivals().filter(entry => !joining.includes(entry)));
    await sync();
    aiDmMark(asked, seen);
    // What this turn posted, for Undo: its update and its roll requests,
    // read from a fresh snapshot (sync() skips when a poll is in flight, and
    // that poll may predate these writes).
    const after = await backend.room(room).catch(() => null);
    const posted = (after?.scenes ?? []).filter(scene => Number(scene.id) > lastScene && String(scene.text).includes(turn.narration.trim().slice(0, 40))).at(-1);
    const requests = (after?.actions ?? []).filter(action => Number(action.id) > seen && String(action.text).startsWith("🎲 DM asks") && asked.includes(action.name));
    // The nemesis's whisper, if this turn sent one, comes off with it.
    const whisper = taunt ? (after?.scenes ?? []).filter(scene => Number(scene.id) > lastScene && String(scene.text).includes(taunt.slice(Math.max(0, taunt.indexOf(NEMESIS_MARK))).slice(0, 60))).at(-1) : null;
    storage.set(AI_DM_LAST(), JSON.stringify({ scene: posted?.id ?? null, extra: whisper ? [whisper.id] : [], actions: requests.map(action => action.id), seen: prevMark }));
    $("ai-dm-undo").hidden = !posted;
    if (why) aiDmLog(why);
    $("ai-dm-status").textContent = aiDmAuto() ? "Autopilot is on: the next turn comes when everyone has acted." : "Done. When the players have acted or rolled, tap DM, go again.";
    return true;
  } catch (error) {
    $("ai-dm-status").textContent = error.message;
    // The server refused this turn because an earlier request took it. That
    // may be another of the host's screens, or this very request: a phone's
    // browser can resend a request that died on the way, and the server then
    // refuses the copy while the original never answers (Dec 6: a player's
    // move went unanswered until the DM tapped DM, go). So this screen waits
    // for that turn's update: once it arrives, the posts it answered count as
    // handled here too; if none comes within AI_DM_AWAIT, nobody took the
    // turn, and the autopilot takes it again.
    if (error.status === 409) {
      aiDmAwait = { scene: lastScene, seen, until: Date.now() + AI_DM_AWAIT };
      if (aiDmAuto()) aiDmLog("Waiting for the DM turn another request took.");
      return false;
    }
    // The autopilot waits a minute after a failure. A turn Claude never
    // answered (timed out before anything was written) tries again in a few
    // seconds. Once Claude answered, its update may already be on the table
    // (a write can land and still time out), so the posts it answered count
    // as handled and nothing is asked twice.
    const timedOut = error.status === 408 && !answered;
    if (answered) aiDmMark(asked, seen);
    aiDmNextStep = Date.now() + (timedOut ? 5000 : 60000);
    if (aiDmAuto()) aiDmLog(timedOut ? "The last DM turn never came back: trying again." : "Couldn't take a turn: " + error.message + " Trying again in a minute.");
    return false;
  } finally {
    aiDmBusy = false;
    button.disabled = false;
  }
}
// Undo the last DM turn: its update and roll requests come off the table, and
// the autopilot holds for a minute so the host can steer or redo it. A fight
// it started stays (End combat now does that).
$("ai-dm-undo").onclick = async () => {
  const last = readJson(AI_DM_LAST(), null);
  if (!last || (last.scene === null && !last.actions?.length) || !window.confirm("Undo Claude's last DM turn? Its update and roll requests are removed for everyone.")) return;
  $("ai-dm-undo").disabled = true;
  try {
    // Each piece is checked against a fresh snapshot and crossed off as it
    // goes, so a retry after a failure finishes the rest.
    const now = await backend.room(room);
    const save = () => storage.set(AI_DM_LAST(), JSON.stringify(last));
    if (last.scene !== null && (now.scenes ?? []).some(scene => String(scene.id) === String(last.scene))) await backend.deleteScene(room, last.scene);
    last.scene = null;
    save();
    for (const id of [...(last.extra ?? [])]) {
      if ((now.scenes ?? []).some(scene => String(scene.id) === String(id))) await backend.deleteScene(room, id);
      last.extra = last.extra.filter(other => other !== id);
      save();
    }
    for (const id of [...(last.actions ?? [])]) {
      if (backend.deleteAction && (now.actions ?? []).some(action => String(action.id) === String(id))) await backend.deleteAction(room, id);
      last.actions = last.actions.filter(other => other !== id);
      save();
    }
    if (last.seen) storage.set(AI_DM_MARK(), JSON.stringify(last.seen)); else storage.remove(AI_DM_MARK());
    apMark(last.seen ?? null);
    storage.remove(AI_DM_LAST());
    aiDmNextStep = Date.now() + 60000;
    $("ai-dm-undo").hidden = true;
    $("ai-dm-out").hidden = true;
    $("ai-dm-status").textContent = "Undone. Steer it and tap DM, go" + (aiDmAuto() ? ", or the autopilot tries again in a minute." : ".");
    aiDmLog("Undid the last DM turn.");
    await sync();
  } catch (error) {
    $("ai-dm-status").textContent = error.message;
  } finally {
    $("ai-dm-undo").disabled = false;
  }
};
// ── Starting something new: an adventure from scratch, and a new character ──
let adventureDraft = null;
$("adv-go").onclick = async () => {
  const button = $("adv-go");
  button.disabled = true;
  $("adv-status").textContent = "Claude is writing the adventure (up to a minute)…";
  try {
    const pitch = $("adv-prompt").value.trim();
    const kind = $("adv-kind").value === "standalone" ? "A standalone one-shot, not tied to the campaign so far." : "The next chapter of this campaign, building on its history and open threads.";
    adventureDraft = await backend.dmAsk(room, "adventure", (kind + " " + pitch).trim(), dmTableState());
    $("adv-title").textContent = adventureDraft.title;
    $("adv-pitch").textContent = adventureDraft.pitch;
    $("adv-opening").textContent = adventureDraft.opening;
    $("adv-notes").textContent = adventureDraft.notes;
    $("adv-out").hidden = false;
    $("adv-status").textContent = "Read it over: use the notes to have the AI DM run it, and post the opening when the table's ready.";
  } catch (error) {
    $("adv-status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
$("adv-use").onclick = () => {
  if (!adventureDraft) return;
  if ($("ai-dm-notes").value.trim() && !window.confirm("Replace your adventure notes with " + (adventureDraft.title || "this adventure") + "?")) return;
  $("ai-dm-notes").value = (adventureDraft.title ? adventureDraft.title.toUpperCase() + "\n" : "") + adventureDraft.notes;
  storage.set(AI_DM_NOTES(), $("ai-dm-notes").value);
  apSave({ notes: $("ai-dm-notes").value });
  $("ai-dm-notes").closest("details")?.setAttribute("open", "");
  $("adv-status").textContent = "Saved as this table's adventure notes. The AI DM reads them every turn; players never see them.";
};
$("adv-open").onclick = async () => {
  if (!adventureDraft) return;
  $("adv-open").disabled = true;
  try {
    await backend.postScene(room, adventureDraft.opening);
    // The opening is the DM's turn: the autopilot waits for the players' answers to it.
    aiDmMark([]);
    $("adv-status").textContent = "Opening posted to the table.";
    await sync();
  } catch (error) {
    $("adv-status").textContent = error.message;
  } finally {
    $("adv-open").disabled = false;
  }
};

let characterDraft = null;
function drawCharacterMaker() {
  $("char-new").hidden = !isHost || !state?.ai || ended || !backend.dmAsk;
  drawLevelup();
  // The party's level once it has loaded, unless the host has typed one.
  if (state?.party?.length && !$("char-level").dataset.edited) $("char-level").value = String(partyLevel());
  $("char-add").disabled = (state?.party?.length ?? 0) >= 8;
  $("char-add").textContent = (state?.party?.length ?? 0) >= 8 ? "The table is full (eight characters)" : "Add to this table";
  drawJoin();
}
$("char-level").oninput = () => { $("char-level").dataset.edited = "1"; };
$("char-go").onclick = async () => {
  const concept = $("char-concept").value.trim();
  if (!concept) { $("char-status").textContent = "Describe the character first."; return; }
  const level = Math.max(1, Math.min(20, Math.round(Number($("char-level").value) || partyLevel())));
  $("char-go").disabled = true;
  $("char-status").textContent = "Claude is building the sheet (up to a minute)…";
  try {
    characterDraft = await backend.dmAsk(room, "character", "Level " + level + ". " + concept, "");
    $("char-name").textContent = characterDraft.name;
    $("char-role").textContent = characterDraft.role + " · " + characterDraft.hp + " HP";
    $("char-backstory").textContent = characterDraft.backstory;
    $("char-moves").textContent = characterDraft.moves;
    $("char-out").hidden = false;
    $("char-status").textContent = "Check the sheet against the rules your table uses before adding it.";
  } catch (error) {
    $("char-status").textContent = error.message;
  } finally {
    $("char-go").disabled = false;
  }
};
$("char-add").onclick = async () => {
  if (!characterDraft || (state?.party?.length ?? 0) >= 8) return;
  $("char-add").disabled = true;
  try {
    const name = await addToTable(characterDraft);
    $("char-status").textContent = name + " joined the table. Players pick them from the character list.";
    $("char-out").hidden = true;
    characterDraft = null;
  } catch (error) {
    $("char-status").textContent = joinError(error);
  } finally {
    drawCharacterMaker();
  }
};

// ── Joining mid-game: from the AI DM card, so a host running the autopilot
// never has to leave it. A ready-made character is one tap; a new one is
// Claude's character tool. Either way the AI DM can narrate the arrival on
// its next turn (straight away out of a fight, if it isn't mid-turn). ──
// Who can still join: the roster (a table started before someone joined the
// campaign) and, at a new game, the ready-made heroes.
function joinable() {
  const here = new Set((state?.party ?? []).map(member => member.name));
  return [...starterParty, ...(isNewGame() ? heroes : [])].filter(member => !here.has(member.name));
}
const joinError = error => /five characters/i.test(error.message) ? "Adding a sixth character needs the latest database update (migration 0019)." : error.message;
// Adds one character (a Claude draft or a ready-made sheet) under a free
// name, sets a draft's HP and AC, and returns the name used.
async function addToTable(member) {
  const fresh = await backend.room(room).catch(() => null);
  const party = (fresh?.party ?? state.party).map(({ name, role, moves }) => ({ name, role, moves }));
  if (party.length >= 8) throw new Error("The table is full (eight characters).");
  const name = freeName(member.name, party);
  await backend.saveParty(room, [...party, { name, role: member.role, moves: member.moves }]);
  await sync();
  const index = state.party.findIndex(entry => entry.name === name);
  if (index >= 0 && Number(member.hp) > 0 && hpAvailable()) {
    await backend.setHp(room, index, { hp: member.hp, max: member.hp, temp: 0, ac: member.ac }).catch(() => {});
    await sync();
  }
  welcomeNewcomer({ name, role: member.role, backstory: member.backstory });
  return name;
}
// Arrivals the AI DM hasn't narrated yet, kept per table so a reload keeps them.
const ARRIVALS = () => "dnd-arrivals:" + room;
const JOIN_ARRIVE = "dnd-join-arrive";
let arrivals = null;
const pendingArrivals = () => (arrivals ??= (readJson(ARRIVALS(), []) ?? []).filter(entry => entry && entry.name));
function keepArrivals(list) {
  arrivals = list;
  storage.set(ARRIVALS(), JSON.stringify(list));
}
function welcomeNewcomer(member) {
  if (!isHost || !state?.ai || !aiDmEnabled() || storage.get(JOIN_ARRIVE) === "0") return;
  keepArrivals([...pendingArrivals().filter(entry => entry.name !== member.name), member].slice(-3));
  const who = member.name.replace(/^The /, "");
  if (!state?.combat && !aiDmBusy) {
    aiDmTurn($("ai-dm-steer").value.trim(), "➕ " + who + " joined: the DM brought them in."); // the host's typed steer goes with it
  } else {
    aiDmLog("➕ " + who + " joined. The DM brings them in on its next turn" + (state?.combat ? " (they roll initiative and go last until they do)." : "."));
  }
}
let joinDraft = null;
function drawJoin() {
  if (!isHost || !state) return;
  const full = (state.party?.length ?? 0) >= 8;
  const ready = full ? [] : joinable();
  $("join-ready").replaceChildren(...ready.map(member => {
    const add = element("button", "ghost", "Add " + member.name);
    add.type = "button";
    add.title = member.role;
    add.onclick = async () => {
      add.disabled = true;
      try {
        const name = await addToTable(member);
        $("join-status").textContent = name + " joined the game. They pick " + name.replace(/^The /, "") + " from the character list on their phone.";
      } catch (error) {
        add.disabled = false;
        $("join-status").textContent = joinError(error);
      }
    };
    return add;
  }));
  $("join-ready").hidden = !ready.length;
  if (state.party?.length && !$("join-level").dataset.edited) $("join-level").value = String(partyLevel());
  $("join-go").disabled = full;
  $("join-add").disabled = full;
  $("join-add").textContent = full ? "The table is full (eight characters)" : "Add them to the game";
  $("join-arrive").checked = storage.get(JOIN_ARRIVE) !== "0";
}
$("join-arrive").onchange = () => storage.set(JOIN_ARRIVE, $("join-arrive").checked ? "1" : "0");
$("join-level").oninput = () => { $("join-level").dataset.edited = "1"; };
$("join-go").onclick = async () => {
  const concept = $("join-concept").value.trim();
  if (!concept) { $("join-status").textContent = "Describe the character first, or tap a ready-made one."; return; }
  const level = Math.max(1, Math.min(20, Math.round(Number($("join-level").value) || partyLevel())));
  $("join-go").disabled = true;
  $("join-status").textContent = "Claude is building the sheet (up to a minute). The game keeps going meanwhile.";
  try {
    joinDraft = await backend.dmAsk(room, "character", "Level " + level + ". " + concept, "");
    $("join-name").textContent = joinDraft.name;
    $("join-role").textContent = joinDraft.role + " · " + joinDraft.hp + " HP";
    $("join-backstory").textContent = joinDraft.backstory;
    $("join-moves").textContent = joinDraft.moves;
    $("join-out").hidden = false;
    $("join-status").textContent = "Look it over, then add them.";
  } catch (error) {
    $("join-status").textContent = error.message;
  } finally {
    drawJoin();
  }
};
$("join-add").onclick = async () => {
  if (!joinDraft) return;
  $("join-add").disabled = true;
  try {
    const name = await addToTable(joinDraft);
    $("join-status").textContent = name + " joined the game. They pick " + name.replace(/^The /, "") + " from the character list on their phone.";
    $("join-out").hidden = true;
    $("join-concept").value = "";
    joinDraft = null;
  } catch (error) {
    $("join-status").textContent = joinError(error);
  } finally {
    drawJoin();
  }
};

// ── Level up: after a milestone the host asks Claude for a character's next
// level from their sheet, goes over the choices with the player, and applies
// it through the normal sheet save (max HP and AC too). ──
let levelDraft = null; // { name, level, before (the sheet asked about), role, hp, ac, moves, changes, choices }
// The numbers the table has recorded for a character (the HP record, the
// built-in sheet's ability scores and combat lines), so Claude starts from
// them rather than guessing a baseline.
function levelupStats(index) {
  const name = partyName(index);
  const sheet = sheets[name];
  const record = hpRecord(index);
  const ac = partyAc(index);
  const lines = ["Max HP: " + (record?.max ?? sheetMaxHp(index) ?? "not recorded") + " · AC: " + (record?.ac ?? ac?.text ?? "not recorded")];
  const mods = abilityMods(sheet);
  if (mods.length) lines.push("Ability scores: " + mods.map(entry => entry.ability + " " + entry.score + " (" + (entry.mod >= 0 ? "+" : "") + entry.mod + ")").join(", "));
  const combat = (sheet?.combat ?? []).filter(([label]) => label !== "HP");
  if (combat.length) lines.push("Combat: " + combat.map(([label, value]) => label + " " + value).join("; "));
  return ("LEVELLING UP " + name + ", the numbers the table has recorded:\n" + lines.join("\n")).slice(0, 2900);
}
function drawLevelup() {
  $("lvl-new").hidden = !isHost || !state?.ai || ended || !backend.dmAsk || !state?.party?.length;
  if ($("lvl-new").hidden) return;
  const select = $("lvl-who");
  const kept = select.value;
  select.replaceChildren(...state.party.map(member => new Option(member.name + (roleLevel(member.role) ? " (level " + roleLevel(member.role) + ")" : ""), member.name)));
  if (state.party.some(member => member.name === kept)) select.value = kept;
  if (!$("lvl-level").dataset.edited) $("lvl-level").value = String(Math.min(20, (roleLevel(state.party.find(member => member.name === select.value)?.role) ?? partyLevel()) + 1));
}
$("lvl-who").onchange = () => { delete $("lvl-level").dataset.edited; drawLevelup(); };
$("lvl-level").oninput = () => { $("lvl-level").dataset.edited = "1"; };
$("lvl-go").onclick = async () => {
  const member = state?.party?.find(entry => entry.name === $("lvl-who").value);
  if (!member) return;
  const level = Math.max(2, Math.min(20, Math.round(Number($("lvl-level").value) || 0)));
  if (!level) { $("lvl-status").textContent = "Pick the level to reach."; return; }
  $("lvl-go").disabled = true;
  $("lvl-out").hidden = true;
  $("lvl-status").textContent = "Claude is levelling up " + member.name + " (up to a minute)…";
  try {
    const index = state.party.indexOf(member);
    const answer = await backend.dmAsk(room, "levelup", levelupPrompt(member.name, level, $("lvl-wishes").value), levelupStats(index));
    const oldMax = hpRecord(index)?.max ?? sheetMaxHp(index);
    // A level never lowers max HP, whatever Claude worked out.
    levelDraft = { ...answer, hp: oldMax ? Math.max(oldMax, answer.hp) : answer.hp, name: member.name, level, before: member.moves, moves: levelupSheet(member.moves, answer.moves) };
    $("lvl-role").textContent = levelDraft.role + " · " + (oldMax ? oldMax + " → " : "") + levelDraft.hp + " max HP · AC " + levelDraft.ac;
    $("lvl-changes").replaceChildren(...levelDraft.changes.map(line => element("li", "", line)));
    $("lvl-choices").replaceChildren(...levelDraft.choices.map(line => element("li", "", line)));
    $("lvl-choices-title").hidden = !levelDraft.choices.length;
    $("lvl-moves").textContent = levelDraft.moves;
    $("lvl-out").hidden = false;
    $("lvl-status").textContent = "Check it with the player (and your table's rules), then apply it. To choose differently, apply and edit the sheet above."
      + (baseSheets[member.name] ? " " + member.name + "'s attack card and spell slots follow too: proficiency +" + levelDraft.proficiency + (levelDraft.slots.some(Boolean) ? ", slots " + levelDraft.slots.filter(Boolean).join("/") : "") + "." : "");
  } catch (error) {
    $("lvl-status").textContent = error.message;
  } finally {
    $("lvl-go").disabled = false;
  }
};
$("lvl-apply").onclick = async () => {
  const draft = levelDraft;
  const index = state?.party?.findIndex(member => member.name === draft?.name) ?? -1;
  if (!draft || index < 0) return;
  // Changed since Claude read it (an item used, an edit): ask again, so
  // nothing that happened in between is lost.
  if (state.party[index].moves !== draft.before) {
    $("lvl-status").textContent = draft.name + "'s sheet changed since Claude read it. Level up again so nothing is lost.";
    $("lvl-out").hidden = true;
    levelDraft = null;
    return;
  }
  $("lvl-apply").disabled = true;
  try {
    const before = hpRecord(index);
    const oldMax = before?.max ?? sheetMaxHp(index);
    // A built-in sheet also takes the new proficiency and spell slots, as a
    // ⚙️ line every phone applies to its attack bonuses, DCs and slots.
    const moves = baseSheets[draft.name] ? withNumbersLine(draft.moves, { proficiency: draft.proficiency, slots: draft.slots }) : draft.moves;
    await backend.saveParty(room, state.party.map((member, at) => at === index ? { name: member.name, role: draft.role, moves } : { name: member.name, role: member.role, moves: member.moves }));
    // The new maximum, and current HP up by what the level added.
    if (hpAvailable()) {
      const gain = oldMax ? Math.max(0, draft.hp - oldMax) : 0;
      const hp = Math.min(draft.hp, (before?.hp ?? draft.hp) + gain);
      await backend.setHp(room, index, { hp, max: draft.hp, temp: before?.temp ?? 0, ac: draft.ac }).catch(() => {});
    }
    tellTable(index, "⬆️ reaches level " + draft.level + (draft.changes.length ? ": " + draft.changes.slice(0, 3).join("; ") : ""));
    $("lvl-status").textContent = draft.name + " is now level " + draft.level + ".";
    $("lvl-out").hidden = true;
    levelDraft = null;
    delete $("lvl-level").dataset.edited;
    await sync();
  } catch (error) {
    $("lvl-status").textContent = error.message;
  } finally {
    $("lvl-apply").disabled = false;
    drawLevelup();
  }
};

// Who at the table has been quiet lately (out of a fight), for the AI DM.
function aiDmSpotlight() {
  const here = [...presentNames()];
  const party = (state?.party ?? []).map(member => member.name);
  const posts = (state?.actions ?? []).filter(action => party.includes(action.name)).map(action => ({ name: action.name, declared: declared(action) }));
  return spotlightLine(here.length >= 2 ? here : party, posts);
}
// One-tap DM moves: each is a steer for one turn.
const AI_DM_MOVES = {
  previously: "Open the session: a short \"previously on\" recap of the story so far (from the campaign history and this session) in three or four sentences, then set the scene and invite the players to act.",
  npc: "Bring in a memorable NPC who fits this scene: a clear want, a distinctive manner, and a line of speech in quotes.",
  twist: "Introduce a twist that raises the stakes, consistent with the adventure notes and what's already been revealed.",
  spotlight: "Give the character who has done the least lately a moment that suits their sheet: a hook, a choice, or a question only they can answer.",
  shop: "Open a shop or a merchant the party can trade with here, fitting the place: describe the merchant in a line, then list four to eight items that suit the party, each with a price in gold pieces (\"Potion of Healing, 50 gp\"). Players buy from their Inventory card; their gold is tracked.",
  wrap: "Bring tonight's session to a satisfying pause: resolve the current moment, start no new fight, and end on a hook for next time.",
  downtime: "Downtime: days or weeks pass between adventures, as fits the story. Resolve what each character said they'd do with the time (training, crafting, research, work, carousing, contacts): one or two sentences each on what came of it, asking for a roll only where luck or skill matters. Say gold spent or earned in the narration, give finds as loot, and put new leads in the journal. For anyone who hasn't said, offer a short hook from the story instead of choosing for them. End on what's next."
};
// The move goes first and the host's own steer is trimmed to fit, so the
// 600-character limit downstream never cuts the move.
const withMove = (steer, move) => {
  const room = 600 - move.length - 7;
  const own = String(steer).trim().slice(0, Math.max(0, room)).trim();
  return own ? move + " Also: " + own : move;
};
for (const button of document.querySelectorAll("#ai-dm-moves [data-move]")) {
  button.onclick = () => {
    if (aiDmBusy) return;
    aiDmTurn(withMove($("ai-dm-steer").value, AI_DM_MOVES[button.dataset.move]), button.textContent.trim() + ".");
  };
}
$("ai-dm-form").onsubmit = event => {
  event.preventDefault();
  aiDmTurn($("ai-dm-steer").value.trim());
};

// Something a character tried, as opposed to the app's own lines (rolls,
// attacks, damage, resources, concentration).
const declared = action => /^[\p{L}"“'(]/u.test(String(action.text)) && !/^is (no longer )?concentrating/i.test(String(action.text));
function presentNames() {
  const now = Date.now();
  return new Set([...hereSeen].filter(([, at]) => now - at < HERE_MEMORY).map(([index]) => partyName(index)).filter(Boolean));
}

// The autopilot: one step per refresh at most, a moment apart.
function aiDmTick() {
  if (!isHost || ended || !state || aiDmBusy || $("ai-dm").hidden || !aiDmAuto()) return;
  holdScreen();
  apBeat();
  // Another screen (or the server) is driving: this one watches.
  if (!apDrives()) {
    aiDmWaitingFor(apServerDrives() ? "the server is running it; this screen follows along." : apLease ? "running on another of your screens." : "starting on this screen…");
    return;
  }
  const now = Date.now();
  for (const action of state.actions ?? []) if (!aiDmSeen.has(action.id)) aiDmSeen.set(action.id, now);
  if (!state.combat) aiDmFightSeen = 0;
  else if (!aiDmFightSeen) aiDmFightSeen = now;
  if (now < aiDmNextStep) return;
  if (aiDmAwait) {
    const newest = Math.max(0, ...(state.scenes ?? []).map(scene => Number(scene.id) || 0));
    if (newest > aiDmAwait.scene) aiDmMark([], aiDmAwait.seen); // the other request's turn arrived
    else if (now < aiDmAwait.until) return;
    else aiDmLog("That DM turn never arrived: taking it again.");
    aiDmAwait = null;
  }
  // Out of a fight, a save asked for during it can still come in.
  if (!state.combat && openRulings().some(ruling => ruling.save && settleRiderSave(ruling))) return;
  if (state.combat ? aiDmFightStep(now) : aiDmStoryStep(now)) aiDmNextStep = Math.max(aiDmNextStep, Date.now() + 1500);
}

// Out of a fight: a DM turn once there's something new and no roll is still
// owed, as soon as the rolls it asked for are in, everyone has posted, a few
// posts have piled up, or enough time has passed (aiDmReady, by the pace).
// What the autopilot is waiting on, on the card, so a quiet table never
// looks stuck.
function aiDmWaitingFor(text) {
  const line = "Autopilot: " + text;
  if (!aiDmBusy && $("ai-dm-status").textContent !== line) $("ai-dm-status").textContent = line;
}
function aiDmStoryStep(now) {
  const mark = readJson(AI_DM_MARK(), null) ?? { after: 0, at: 0, asked: [] };
  const age = action => now - (aiDmSeen.get(action.id) ?? now);
  const fresh = (state.actions ?? []).filter(action => Number(action.id) > mark.after && !dmMadePost(action))
    .map(action => ({ id: action.id, name: action.name, roll: String(action.text).startsWith("🎲 "), age: age(action) }));
  // Every roll still owed, from this turn's requests or an earlier one's.
  const owed = (state.party ?? []).flatMap((_, index) => pendingRollAsks(index).filter(({ ask }) => ask.kind !== "attack")
    .map(({ ask, action }) => ({ id: action.id, who: partyName(index) ?? "", label: rollAskLabel(ask), age: age(action) })));
  // Who the last DM turn asked to roll, read from the table itself: its roll
  // requests come after the mark. The screen that didn't take the turn (or
  // took it on another device) knows them too.
  const asked = [...new Set([...(mark.asked ?? []), ...(state.actions ?? [])
    .filter(action => Number(action.id) > mark.after && String(action.text).startsWith("🎲 DM asks")).map(action => action.name)])];
  const next = aiDmReady({ fresh, owed, asked, present: [...presentNames()], pace: aiDmPace() });
  if (!next.go) {
    aiDmWaitingFor(next.wait);
    return false;
  }
  aiDmTurn("", next.why);
  return true;
}

// In a fight: hit calls and damage first, then whose turn it is.
let aiDmWaiting = false;
const RIDER_SAVES_KEY = () => "dnd-rider-saves:" + room; // save rolls that already settled a rider
const REACTION_WAIT = 60000; // a reaction asked on the target's phone
const SAVE_WAIT = 120000; // a rider's save asked of the target
// A rider's save the autopilot asked for, settled by the target's roll once
// it's posted (in or out of a fight: a late roll after the last enemy fell
// still counts).
function settleRiderSave(ruling) {
  const name = partyName(ruling.index);
  if (!name || ruling.asked == null) return false;
  const used = readJson(RIDER_SAVES_KEY(), []);
  const answer = riderSaveAnswer(state.actions, name, ruling.save, ruling.asked, used);
  if (!answer) return false;
  storage.set(RIDER_SAVES_KEY(), JSON.stringify([...used, answer.id].slice(-40))); // one roll settles one rider
  resolveRuling(ruling.id, answer.result === "failed" ? 0 : 1);
  aiDmLog(ruling.who + (answer.result === "failed" ? " failed" : " made") + " the " + ruling.save.roll + " (" + ruling.source + ").");
  return true;
}
// Reactions kept with the table (asked by the server, or by this screen
// before a hand-over), set apart from those this screen's own rulings hold.
function aiDmSharedAsks() {
  const used = usedNow();
  if (!apShared() || !used) return null;
  const mine = new Set(openRulings().map(entry => entry.ask).filter(Boolean));
  return { used, others: { ...used, reactions: used.reactions.filter(ask => !mine.has(ask.id)) } };
}
// One the server settled while this screen was away is settled here without
// landing again; one it asked and left is settled here once its answer comes
// (or the minute runs out), as the server would have.
function aiDmSharedReactions(now) {
  const shared = aiDmSharedAsks();
  if (!shared) return false;
  let acted = false;
  for (const ruling of openRulings().filter(entry => entry.ask && shared.used.settled.includes(entry.ask))) {
    if (!openRulings().some(entry => entry.id === ruling.id)) continue;
    for (const other of openRulings().filter(entry => entry.hit === ruling.hit)) settleRuling(other.id);
    aiDmLog(ruling.who + "'s " + ruling.reaction + " was settled by the server while this screen was away.");
    acted = true;
  }
  const { settle } = reactionsDue(usedRoom(), shared.others, now + apSkew);
  for (const { ask, used, answered, outcome } of settle) {
    usedSave(kept => usedSettle(kept, ask, used));
    const who = partyName(ask.index).replace(/^The /, "");
    // One hit after another (each its own hit at 0 HP).
    outcome.hits.filter(hit => hit.amount > 0).reduce((chain, hit) => chain.then(() => adjustHp(ask.index, -hit.amount, $("ai-dm-status"), { crit: Boolean(hit.crit) })), Promise.resolve()).catch(() => {});
    // Saves the hit carried: asked of the target and settled by their roll,
    // like a rider's.
    const asks = outcome.saves.map(save => ({ id: rulingId(), hit: "shared-" + ask.id, index: ask.index, who, source: save.source,
      text: save.source + " → " + who + ": " + save.save.roll + (save.condition ? " or " + save.condition : ""), save: save.save, turn: rulingTurn(), made: Date.now(),
      options: [{ label: "Failed", amount: Number(save.failed) || 0, note: " (failed the save)", ...(save.condition ? { condition: save.condition } : {}) }, { label: "Saved", amount: Number(save.saved) || 0, note: " (saved)" }] }));
    if (asks.length) saveRulings([...openRulings(), ...asks]);
    aiDmLog(who + (used ? " used " + ask.name : answered ? " took the hit" : " didn't answer in time: the hit lands") + " (asked before the hand-over).");
    acted = true;
  }
  return acted;
}
const aiDmSharedWait = now => {
  const shared = aiDmSharedAsks();
  return shared ? reactionWaitText(usedRoom(), shared.others, now + apSkew) : "";
};
function aiDmFightStep(now) {
  if (!encounterLoaded) return false;
  // An enemy's attack the app couldn't settle on its own: on autopilot the
  // AI DM rules it, so nothing waits on a tap. Rage halves the weapon damage
  // (resistance); an unconfirmed AC is ruled a hit; a reaction (Shield,
  // Uncanny Dodge) is the target's to choose on their phone, and after a
  // minute without an answer the hit lands as rolled. A rider's saving throw
  // is asked of the target, and their roll settles it. Rulings left from an
  // earlier turn are settled the same way.
  if (aiDmSharedReactions(now)) return true;
  const all = openRulings();
  for (const ruling of all) {
    if (ruling.save) continue;
    // The hit (and what it carried) waits while its reaction is being chosen.
    if (all.some(other => other.reaction && other.hit === ruling.hit && now - Number(other.made ?? 0) < REACTION_WAIT)) continue;
    const option = ruling.raging && ruling.options?.[1] ? 1 : 0;
    resolveRuling(ruling.id, option);
    aiDmLog("Ruled: " + (ruling.options?.[option]?.label ?? "applied") + " (" + ruling.text + ")" + (ruling.reaction ? ": no answer on " + ruling.who + "'s " + ruling.reaction + "." : "."));
    return true;
  }
  // Not while the same hit still waits on something else (a reaction like
  // Shield could turn it into a miss).
  for (const ruling of all.filter(entry => entry.save && !all.some(other => other.hit === entry.hit && !other.save))) {
    const name = partyName(ruling.index);
    if (!name) continue;
    if (ruling.asked == null) {
      saveRulings(openRulings().map(entry => entry.id === ruling.id ? { ...entry, asked: maxActionId(), askedAt: now } : entry));
      tellTable(ruling.index, rollAskText(ruling.save.roll, ruling.save.target, ruling.source));
      aiDmLog("Asked " + ruling.who + " for a " + rollAskLabel(ruling.save) + " (" + ruling.source + ").");
      return true;
    }
    if (settleRiderSave(ruling)) return true;
  }
  // The fight waits only on this turn: a reaction still being chosen, or a
  // save just asked for (for up to two minutes; after that the fight goes on
  // and the save settles whenever it's rolled).
  const turnNow_ = rulingTurn();
  const left = openRulings().filter(entry => entry.turn && entry.turn === turnNow_
    && (entry.save ? now - Number(entry.askedAt ?? now) < SAVE_WAIT : entry.reaction));
  // A reaction the server asked about before handing over, still waiting:
  // whose it is and who can act, so the table doesn't look frozen.
  const sharedWait = aiDmSharedWait(now);
  if (sharedWait) {
    aiDmWaitingFor(sharedWait.charAt(0).toLowerCase() + sharedWait.slice(1));
    aiDmWaiting = true;
    return false;
  }
  if (left.length) {
    const saves = left.filter(entry => entry.save);
    aiDmWaitingFor(saves.length ? "waiting for " + [...new Set(saves.map(entry => entry.who))].join(", ") + " to roll a save."
      : "waiting for " + [...new Set(left.map(entry => entry.who))].join(", ") + " to choose a reaction.");
    aiDmWaiting = true;
    return false;
  }
  aiDmWaiting = false;
  const call = document.querySelector("#hit-list li.hit-ask .hit-buttons button.cta");
  if (call) {
    const what = call.closest("li").querySelector("span")?.textContent ?? "";
    call.click();
    aiDmLog("Called it (" + call.textContent.toLowerCase() + "): " + what);
    return true;
  }
  const hit = document.querySelector("#hit-list li:not(.hit-ask)");
  if (hit) {
    const retarget = hit.querySelector("select.hit-retarget");
    if (retarget && !retarget.value) {
      const standing = [...retarget.options].find(option => option.value);
      if (standing) {
        retarget.value = standing.value;
        retarget.dispatchEvent(new Event("change"));
      } else hit.querySelector(".hit-buttons button.quiet")?.click();
      return true;
    }
    // Damage sent with a to-hit that doesn't beat the AC (the inbox flags it
    // "a miss?"): it missed, so it's dismissed, never applied.
    const what = hit.querySelector("span")?.textContent ?? "";
    if (/— a miss\?/.test(what)) {
      [...hit.querySelectorAll(".hit-buttons button")].find(button => button.textContent === "Dismiss")?.click();
      aiDmLog("Missed the AC, no damage: " + what);
      return true;
    }
    const button = hit.querySelector(".hit-buttons button.cta:not(:disabled)") ?? hit.querySelector(".hit-buttons button.danger-soft:not(:disabled)");
    if (button) {
      button.click();
      aiDmLog("Applied: " + what);
      return true;
    }
  }
  // Paused by the DM, or left mid-round last time: what was already rolled is
  // settled above, and nothing new starts until it's picked back up.
  if (heldNow()) {
    aiDmWaitingFor("the fight is paused. Pick it back up on the Combat tab.");
    return false;
  }
  if (enemies.length && enemies.every(enemyOut)) {
    aiDmNextStep = now + 60000; // the turn below sets the real pace
    toggleCombat().then(() => aiDmTurn(FIGHT_OVER, "Every enemy is down or fled: fight over."));
    return true;
  }
  const order = liveOrder();
  const combat = state.combat;
  if (!combat.turn) {
    const players = order.filter(entry => entry.kind === "pc");
    const missing = players.filter(entry => entry.initiative === null).map(entry => entry.name.replace(/^The /, ""));
    if (missing.length) aiDmWaitingFor("waiting for initiative: " + missing.join(", ") + ".");
    if (players.every(entry => entry.initiative !== null) || now - aiDmFightSeen > 60000) {
      stepTurn(1);
      aiDmLog("Initiative is in: the fight begins.");
      return true;
    }
    return false;
  }
  // A player's turn just ended: a boss with legendary actions left this round
  // takes one (one swing of its first attack) at the party, targeted the
  // same way as its own turn.
  // The last turn seen is kept with the table too, so a screen that just
  // took over from the server answers the turn that ended there, once.
  const turnNow = combat.turn + "@" + combat.round;
  const shared = usedNow();
  const turnBefore = (apShared() && shared?.seen) || aiDmLastTurn;
  aiDmLastTurn = turnNow;
  // A boss's lair acts once a round (initiative 20): early in the round.
  const lairBoss = enemies.find(enemy => enemy.hp > 0 && enemy.lair?.length && lairRecord(enemy.id) !== combat.round);
  if (lairBoss) {
    const targets = order.filter(entry => entry.kind === "pc" && (hpRecord(entry.character)?.hp ?? 1) > 0);
    const target = targets[enemyTargetIndex(targets.map(entry => ({ hp: hpRecord(entry.character)?.hp ?? 1, max: hpRecord(entry.character)?.max ?? 1 })), aiDmDifficulty())];
    if (target) {
      enemyTargets.set(lairBoss.id, String(target.character));
      drawEncounter();
      const lair = document.querySelector('article.enemy[data-enemy="' + CSS.escape(String(lairBoss.id)) + '"] button.enemy-lair:not(:disabled)');
      if (lair) {
        lair.click();
        aiDmLog("🏰 " + lairBoss.name + "'s lair acts at " + target.name.replace(/^The /, "") + ".");
        aiDmNextStep = now + 3000;
        // A player's turn that just ended is still to be answered (a
        // legendary action): keep it for the next step.
        aiDmLastTurn = turnBefore;
        return true;
      }
    }
  }
  if (apShared() && shared && shared.seen !== turnNow) usedSave(kept => ({ ...kept, seen: turnNow }));
  if (turnBefore && turnBefore !== turnNow && turnBefore.startsWith("pc:") && turnBefore !== shared?.legendaryAfter) {
    const boss = enemies.find(enemy => enemy.hp > 0 && enemy.attacks?.length && "en:" + enemy.id !== combat.turn
      && legendaryLeft(enemy, legendaryRecord(enemy.id), legendaryStamp(order, combat.turn, combat.round, "en:" + enemy.id)) > 0);
    const targets = order.filter(entry => entry.kind === "pc" && (hpRecord(entry.character)?.hp ?? 1) > 0);
    const target = boss && targets[enemyTargetIndex(targets.map(entry => ({ hp: hpRecord(entry.character)?.hp ?? 1, max: hpRecord(entry.character)?.max ?? 1 })), aiDmDifficulty())];
    if (boss && target) {
      enemyTargets.set(boss.id, String(target.character));
      drawEncounter();
      const legend = document.querySelector('article.enemy[data-enemy="' + CSS.escape(String(boss.id)) + '"] button.enemy-legendary:not(:disabled)');
      if (legend) {
        legend.click();
        usedSave(kept => ({ ...kept, legendaryAfter: turnBefore }));
        aiDmLog("👑 " + boss.name + " takes a legendary action at " + target.name.replace(/^The /, "") + ".");
        aiDmNextStep = now + 3000;
        return true;
      }
    }
  }
  // Mid-round narration: after a few attacks, or at once for a big moment
  // (someone drops, a critical hit, a death save), never sooner than 15
  // seconds after the DM last spoke.
  const said = readJson(AI_DM_MARK(), null) ?? { after: 0, round: 0, at: 0, down: [] };
  if (combat.round <= (said.round ?? 0) && now - (said.at ?? 0) > 15000) {
    const since = (state.actions ?? []).filter(action => Number(action.id) > said.after);
    const wasDown = new Set(said.down ?? []);
    const why = fightNarrationDue({ beats: fightBeats(since), every: aiDmNarrateEvery(), newlyDown: downNow().filter(name => !wasDown.has(name)) });
    if (why) {
      aiDmTurn("Narrate the fight since your last update (" + why + "): what happened, how it looks now. Don't end the round or ask for attack rolls.", "Narrated the fight: " + why + ".");
      return true;
    }
  }
  const current = order.find(entry => entry.key === combat.turn);
  if (current?.kind === "enemy") {
    const enemy = enemies.find(foe => "en:" + foe.id === combat.turn);
    if (!enemy || enemy.hp <= 0) { stepTurn(1); return true; }
    const key = combat.turn + "@" + combat.round;
    if (storage.get(AI_DM_ENEMY()) === key) {
      stepTurn(1); // its attacks went out on the last step
      return true;
    }
    storage.set(AI_DM_ENEMY(), key);
    // The server ran this turn just before this screen took over (its attack
    // is the newest story line, past its damage and saves): not again.
    if (enemyTurnTaken(state.actions, enemy.name)) return true;
    // On the battle map it goes after someone it can reach or shoot.
    const standing = order.filter(entry => entry.kind === "pc" && (hpRecord(entry.character)?.hp ?? 1) > 0);
    const targets = mapMissing ? standing : inReach({ tokens: visibleTokens(), terrain: mapTerrain, enemies, enemy }, state, standing);
    const target = targets[enemyTargetIndex(targets.map(entry => ({ hp: hpRecord(entry.character)?.hp ?? 1, max: hpRecord(entry.character)?.max ?? 1 })), aiDmDifficulty())];
    if (!target || !enemy.attacks?.length) {
      aiDmLog(enemy.name + " holds back this turn.");
      return true;
    }
    enemyTargets.set(enemy.id, String(target.character));
    drawEncounter();
    const run = document.querySelector('article.enemy[data-enemy="' + CSS.escape(String(enemy.id)) + '"] button.enemy-run');
    if (run) {
      run.click();
      aiDmLog(enemy.name + " attacks " + target.name.replace(/^The /, "") + ".");
    } else aiDmLog(enemy.name + " has no attack to run; moving on.");
    aiDmNextStep = now + 3000; // a beat before the turn moves on
    return true;
  }
  // A player's turn: theirs to take. As each new round begins, the DM
  // narrates the round that just ended (from the attack lines the app
  // posted) and answers anything the characters tried besides attacking.
  const mark = readJson(AI_DM_MARK(), null) ?? { after: 0, round: 0 };
  if (combat.round > (mark.round ?? 0) && (state.actions ?? []).some(action => Number(action.id) > mark.after)) {
    aiDmTurn("Round " + combat.round + " begins. Narrate the round that just ended.", "Round " + combat.round + ": narrated the last round.");
    return true;
  }
  if (current?.kind === "pc") aiDmWaitingFor(current.name.replace(/^The /, "") + "'s turn in the fight.");
  return false;
}

// ── DM tab shortcuts: a chip per card that's showing; a tap scrolls to it
// (and opens it, if it folds), so the DM doesn't scroll past everything. ──
function drawDmJump() {
  for (const chip of $("dm-jump").querySelectorAll("[data-jump]")) {
    const target = $(chip.dataset.jump);
    chip.hidden = !target || target.hidden;
  }
  markDmHere();
}
// The chip for the card the DM is reading lights up: the showing target whose
// top has passed under the sticky jump row last. Groups sit inside the mic
// card, so the deepest one wins over the card around it.
function markDmHere() {
  if (currentTab !== "dm") return;
  const line = $("dm-jump").getBoundingClientRect().bottom + 24;
  let here = null, best = -Infinity;
  for (const chip of $("dm-jump").querySelectorAll("[data-jump]")) {
    const target = $(chip.dataset.jump);
    if (chip.hidden || !target || target.hidden || target.offsetParent === null) continue;
    const top = target.getBoundingClientRect().top;
    if (top <= line && top > best) { best = top; here = chip; }
  }
  for (const chip of $("dm-jump").querySelectorAll("[data-jump]")) {
    chip.classList.toggle("is-here", chip === here);
    if (chip === here) chip.setAttribute("aria-current", "location");
    else chip.removeAttribute("aria-current");
  }
  // Slide the row only when the lit chip changes, and never while the DM is
  // swiping it (or just after, while it coasts): a row that snapped back on
  // every page scroll couldn't be swiped across on a phone.
  const changed = here !== dmHereChip;
  dmHereChip = here;
  if (here && changed && Date.now() - dmRowTouched > DM_ROW_HANDS_OFF) {
    const nav = $("dm-jump");
    const left = here.offsetLeft, right = left + here.offsetWidth; // the sticky row is the chips' offset parent
    if (left < nav.scrollLeft) nav.scrollLeft = left - 16;
    else if (right > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = right - nav.clientWidth + 16;
  }
}
for (const type of ["touchstart", "touchmove", "touchend", "pointerdown", "wheel"]) {
  $("dm-jump").addEventListener(type, () => { dmRowTouched = Date.now(); }, { passive: true });
}
window.addEventListener("scroll", () => {
  if (currentTab !== "dm" || dmHereFrame) return;
  dmHereFrame = requestAnimationFrame(() => { dmHereFrame = 0; markDmHere(); });
}, { passive: true });
for (const chip of $("dm-jump").querySelectorAll("[data-jump]")) {
  chip.onclick = () => {
    const target = $(chip.dataset.jump);
    if (!target || target.hidden) return;
    if (target.tagName === "DETAILS") target.open = true;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };
}

// ── Speech fixes: the DM's list of names the mic mishears, kept on this
// phone for every table (src/encounter.js applies it in publish). ──
const SPEECH_FIXES = "dnd-speech-fixes";
function speechFixes() {
  const saved = storage.get(SPEECH_FIXES);
  return saved === null ? DEFAULT_CORRECTIONS : parseCorrections(saved);
}
function drawSpeechFixes() {
  $("speech-fixes-text").value = formatCorrections(speechFixes());
  $("speech-fixes-status").textContent = speechFixes().length + " fixes.";
}
$("speech-fixes").addEventListener("toggle", () => { if ($("speech-fixes").open) drawSpeechFixes(); });
$("speech-fixes-text").oninput = () => {
  storage.set(SPEECH_FIXES, $("speech-fixes-text").value);
  const count = parseCorrections($("speech-fixes-text").value).length;
  $("speech-fixes-status").textContent = count + (count === 1 ? " fix" : " fixes") + " saved. Each line needs → (or -> or =) between the heard words and the meant ones.";
};
$("speech-fixes-reset").onclick = () => {
  storage.remove(SPEECH_FIXES);
  drawSpeechFixes();
  $("speech-fixes-status").textContent = "Back to the defaults.";
};

// ── Who an update is for: everyone, or part of a split party. The choice
// stays until the DM changes it, so a run of updates to the vault all go
// there. While it's private, a banner by the mic says so (with a one-tap way
// back to everyone), and speech isn't published on its own: the DM taps
// Publish update for each private update. ──
const SCENE_TO = () => "dnd-scene-to:" + room;
function sceneTo() {
  const picked = readJson(SCENE_TO(), []);
  const names = (state?.party ?? []).map(member => member.name).filter(name => picked.includes(name));
  return names.length && names.length < (state?.party?.length ?? 0) ? names : null;
}
function drawSceneTo() {
  const box = $("scene-to");
  if (!isHost || !state?.party) { box.hidden = true; $("scene-to-note").hidden = true; return; }
  box.hidden = false;
  const to = sceneTo();
  const chip = (label, on, onclick, aria) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip" + (on ? " is-on" : "");
    button.textContent = label;
    button.setAttribute("aria-pressed", String(on));
    if (aria) button.setAttribute("aria-label", aria);
    button.onclick = onclick;
    return button;
  };
  const set = names => { storage.set(SCENE_TO(), JSON.stringify(names)); drawSceneTo(); };
  box.replaceChildren(element("span", "fineprint", "To:"), chip("Everyone", !to, () => set([])),
    ...state.party.map(({ name }) => {
      const on = Boolean(to?.includes(name));
      return chip(name.replace(/^The /, ""), on, () => set(on ? to.filter(other => other !== name) : [...(to ?? []), name]), (on ? "Stop sending to " : "Send only to ") + name);
    }));
  // Shown by the mic, outside the fold, so a private To is never missed.
  const note = $("scene-to-note");
  note.hidden = !to;
  if (!to) return;
  clearPublishTimers();
  $("manual-controls").open = true;
  const everyone = document.createElement("button");
  everyone.type = "button";
  everyone.className = "ghost";
  everyone.textContent = "Send to everyone";
  everyone.onclick = () => set([]);
  note.replaceChildren(element("span", "", "🔒 Private: updates go only to " + to.map(name => name.replace(/^The /, "")).join(", ")
    + ". Speech waits in the draft until you tap Publish update."), everyone);
}

// ── Start ── Last in the file: everything above (including constants a
// cached table draws with at once, like the split-party To setting) must be
// defined before the first draw.
// Home-screen app (manifest.json + sw.js): installable, and opens offline.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

if (room && (!backend.hosted || backend.user())) enterRoom();
else showLobby(room ? "Sign in to join the table." : "");
