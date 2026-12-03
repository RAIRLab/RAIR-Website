import {parseProblem} from "../src/web/formula.js";
import {witnessExample} from "../src/web/problems.js";
import {challenges} from "../src/web/challenges.js";
import {dependencyText,search,format,proofLines,proofInputs,namedPremises,goalSequent,formatSequent} from '../src/web/logic.js';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const names=a=>a.length?a.join(', '):'∅';
const challengePicker=`<select id="challenge-picker" aria-label="Select a challenge" hidden><option value="" selected disabled>or select a challenge</option>${[...new Set(challenges.map(c=>c.group))].map(group=>'<optgroup label="'+esc(group)+'">'+challenges.filter(c=>c.group===group).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>').join('')+'</optgroup>').join('')}</select>`;
const challengeExplanation=`<details id="challenge-explanation" hidden>
<summary><span>About this problem</span> <strong id="challenge-title"></strong></summary>
<p id="challenge-group"></p>
<p id="challenge-question"></p>
<details id="challenge-clues"><summary>Notation and premises</summary><p id="challenge-note"></p><ol id="challenge-premises"></ol><p id="challenge-target"></p></details>
</details>`;
export function proofPanel(){
 const p=parseProblem(witnessExample),it=search(p);let step;while(!(step=it.next()).done){}
 const proof=step.value.proof,lines=proofLines(proof),assumptions=[...namedPremises(p.premises),...lines.flatMap(l=>l.introduced)];
 return `<section class="proof-panel" id="proof-panel" aria-labelledby="proof-title">
<div class="proof-head"><div class="proof-heading"><h2 id="proof-title" tabindex="-1">Graphical Natural Deduction</h2><a class="proof-guide-link" href="/natural-deduction/">What am I looking at?</a></div><div class="head-actions"><button class="panel-link" id="edit-goal" type="button" aria-haspopup="dialog" aria-controls="formula-dialog" hidden>Prove your own formula</button>${challengePicker}</div></div>
<div class="proof-context"><div class="goal-row"><span class="over">Goal</span><span class="math" id="goal">${esc(goalSequent(p))}</span></div></div>
<div class="proof-view">
${challengeExplanation}
<div id="proof-stage" hidden tabindex="0" role="group" aria-label="3D search tree. Grab or use arrow keys for manual camera control. Select a formula to inspect its branch."></div>
<div id="text-proof"><details open id="proof-record" class="proof-record"><summary>Proof transcript</summary><p id="record-note">Each line lists its premises and the hypotheses still open at that step.</p><ol id="proof-lines">${lines.map(l=>'<li><span class="math">'+esc(l.formula)+'</span><span class="reason">'+esc(l.rule)+' · from '+esc(proofInputs(l))+' · '+esc(dependencyText(l.required))+(l.discharged.length?' · discharge '+l.discharged.join(', '):'')+'</span></li>').join('')}</ol></details></div>
</div>
<div class="scope-guide"><span class="given">Given premises</span><span class="local">Temporary hypotheses</span></div>
<div class="instrument-meta"><span class="status" id="proof-status" role="status">Worked proof</span><span id="activity">A checked derivation from the named premises.</span><span id="orbit-hint" hidden>Grab to hold the view · drag to rotate</span><span id="playback-note" class="read-label">Hyperslate rules</span></div>
<div class="proof-bar"><div id="proof-tools" class="proof-tools"><label id="auto-control" class="autoplay" hidden><input type="checkbox" id="autoplay" checked> Auto-advance</label><button type="button" id="inspect-proof" aria-haspopup="dialog" commandfor="inspector-dialog" command="show-modal" aria-controls="inspector-dialog"><span class="detail-prefix">Proof </span>details</button><button type="button" id="pause" hidden>Pause</button><button type="button" id="new-goal" hidden>New goal</button></div></div>
<dialog class="proof-dialog" id="inspector-dialog" aria-labelledby="inspector-title"><div class="dialog-head"><h2 id="inspector-title">Proof details</h2><form method="dialog"><button type="submit">Close</button></form></div>
<div id="rule-legend" aria-label="Connection colors by inference rule"></div>
<div class="branch-book"><label for="branch-picker"><strong>Branch assumptions</strong></label> <select id="branch-picker" hidden aria-label="Inspect a branch"><option value="">Follow search</option></select>
<p class="branch-summary" id="branch-summary">Conclusion: ${esc(formatSequent(namedPremises(p.premises).map(h=>({name:h.name,formula:format(h.f)})),format(p.goal)))} · ${esc(dependencyText(proof.required))}</p>
<details id="key-details"><summary>Assumption key</summary><dl id="assumption-key">${assumptions.map(h=>'<div data-kind="'+(h.name.startsWith('A')?'premise':'hypothesis')+'"><dt>'+(h.name.startsWith('A')?'Premise ':'Hypothesis ')+esc(h.name)+'</dt><dd>'+esc(format(h.f))+'</dd></div>').join('')}</dl>
<p class="key-hint">The Goal line shows the premises to the left of ⊢ and the conclusion to the right. On the graph, a verified step’s brackets show its undischarged dependencies. A names a premise; H names a temporary hypothesis. Arrows run from the inputs of a rule to its conclusion. Reusing an assumption adds an arrow from the same node. A verified branch lists only the assumptions it used and has not discharged. An empty dependency list, [∅], means the statement needs no assumptions.</p></details></div>
</dialog>
<dialog class="proof-dialog" id="formula-dialog" aria-labelledby="formula-title"><div class="dialog-head"><h2 id="formula-title">Prove your own formula</h2><form method="dialog"><button type="submit">Close</button></form></div>
<div id="problem-entry" hidden>
<form id="formula-form"><label for="formula-input">Enter a formula</label><div class="formula-entry"><input id="formula-input" type="text" maxlength="1800" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="syntax-help formula-error" placeholder="e.g. (P &amp; Q) -&gt; P"><button type="submit">Prove</button></div>
<p id="formula-error" role="alert"></p><details><summary>Syntax and examples</summary><p id="syntax-help">Enter a goal on its own, or put premises before a turnstile: <code>P, P -&gt; Q |- Q</code>. The search uses the connective rules and the four first-order quantifier rules. An existential witness stays inside its subproof. Equality can occur in formulas, but there is no equality-substitution rule. A colon separates the variables from the claim: <code>∀v: v − v = 0</code> or <code>∀u v: P(u,v)</code>. A period also works, as does a comma after a single variable. Use parentheses to end the claim before another connective.</p>
<p><code>not, &amp;, |, -&gt;, &lt;-&gt;, forall, exists, =, !=</code> or <span class="math">¬ ∧ ∨ → ↔ ∀ ∃ = ≠</span>. You can also type <code>~</code>, <code>/\\</code>, <code>\\/</code>, or <code>and, or, implies, iff</code>. Search is bounded; an unsuccessful search does not show a formula is false.</p>
<p>Arithmetic: type <code>-v</code> for a negative and <code>u - v</code> for a difference; the mathematical minus sign <code>−</code> also works. Unary minus binds first, then multiplication (<code>*</code>, <code>×</code>, or <code>·</code>), then addition and subtraction from left to right. Use parentheses to change the order: <code>-(u + v)</code> negates the whole sum.</p>
<p>Type <code>0</code> or <code>zero</code> for zero. Numerals up to 100 abbreviate successor steps: <code>2</code> is <code>s(s(0))</code>. Supply any arithmetic laws your proof needs as premises.</p>
<p>For a natural coefficient, type <code>a ∈ ℕ</code> or <code>a \\in \\mathbb{N}</code>. Write scalar multiplication by juxtaposition: <code>2v</code>, <code>a v</code>, <code>a(bv)</code>, or <code>(a + b)v</code>. A space separates longer names. Ordinary function calls such as <code>f(x)</code> still work.</p>
<p>Set membership: <code>x in a</code> or <code>x ∈ a</code> means x belongs to a; <code>x notin a</code> or <code>x ∉ a</code> means it doesn’t. Type <code>empty</code> for ∅, <code>a union b</code> for a ∪ b, or <code>a intersect b</code> for a ∩ b. Intersection groups first: <code>a ∪ b ∩ c</code> means <code>a ∪ (b ∩ c)</code>.</p>
<p>For a whole family of sets, <code>union(a)</code> is ⋃a. For a nonempty family, <code>intersection(a)</code> is ⋂a. Include the membership definitions your argument uses as premises.</p>
<div class="formula-examples"><button type="button" data-formula="∀x (x × 0 = 0) ⊢ (2 + 3) × 0 = 0">Multiply a sum by zero</button><button type="button" data-formula="P &lt;-&gt; Q |- not P &lt;-&gt; not Q">Biconditional with negation</button><button type="button" data-formula="${esc(witnessExample)}">Existential witness</button><button type="button" data-formula="P | Q, P -&gt; R, Q -&gt; R |- R">Proof by cases</button><button type="button" data-formula="∀x (x ∈ a ∩ b ↔ (x ∈ a ∧ x ∈ b)); ∀x (x ∈ a ∪ b ↔ (x ∈ a ∨ x ∈ b)) ⊢ ∀x (x ∈ a ∩ b → x ∈ a ∪ b)">From intersection to union</button></div></details></form>
</div></dialog>
</section>`;
}
