import '@fontsource/dotgothic16/400.css';
import '@fontsource/silkscreen/400.css';
import './lab.css';
import { decodeBlueprint, encodeBlueprint, findNode, findSocket, mirrorPath, missingParts, parentPath, totalStats, type ResolvedNode } from '../assembly/blueprint.ts';
import type { PartRegistry } from '../assembly/registry.ts';
import { Session, type Change } from '../assembly/session.ts';
import type { Blueprint, Livery, PartDef, Pose, Swing } from '../assembly/types.ts';
import { DEFAULT_COLORS } from '../render/palette.ts';
import { pullable } from '../assembly/unit.ts';
import { renderProblems } from '../render/problems.ts';
import { DEFAULT_LOOK, type Look } from '../render/pipeline.ts';
import type { Angle, View } from '../stage/camera.ts';
import { Stage, type Controls } from '../stage/stage.ts';
import { h, keepFocus, legible } from './dom.ts';
import { Hangar, sameBuild } from './hangar.ts';
import { panels, TABS, type Tab } from './tabs.ts';

/** Everything a package supplies to get a full editor. */
export interface LabConfig {
  id: string;
  title: string;
  /** Word for the thing being built: "mech", "ship". */
  noun: string;
  registry: PartRegistry;
  /** Kind of the root part. */
  rootKind: string;
  scale: number;
  floorY: number;
  groundKinds: readonly string[];
  panelScale?: number;
  views: readonly View[];
  home: string;
  /** Names for part kinds. Unlisted kinds fall back to their id. */
  kinds: Record<string, { label: string; jp?: string }>;
  /** Tags that name a design family. Any other tag, like "gun", says what a part does and is printed on its card. */
  styles?: readonly string[];
  /** `cost: true` is for stats stored as negative numbers, like power draw. They are shown as positive ones. */
  stats: readonly { key: string; label: string; max: number; cost?: boolean }[];
  /** Warnings derived from the totals. */
  audit?(stats: Record<string, number>): string[];
  poses: readonly Pose[];
  presets: readonly Blueprint[];
  liveries: readonly { name: string; livery: Livery }[];
  look?: Partial<Look>;
  controls?: Partial<Controls>;
  /** Camera angle for catalogue pictures, by part kind: [yaw, pitch]. Default [32, 18], from the front. */
  thumbViews?: Record<string, readonly [number, number]>;
  /** What FIRE does with blades. Taken in turn. */
  swings?: readonly Swing[];
  /** Ring radius and grid size of the holographic deck. */
  deck?: { ring: number; cell: number };
  /** Which side of the unit the key light favours in the isometric view. A ship shows more of itself along its flank. Default front. */
  isoLight?: 'front' | 'flank';
  /** Something of known size to stand on the deck, written like a part. */
  scenery?: PartDef;
}

/** How this visit started, which decides what happens to the visitor's own saved build. */
export interface Arrival {
  /** Looking at one part by itself. Never saved. */
  solo?: boolean;
  /** The build came with a link and is not the visitor's own. */
  guest?: boolean;
  /** The visitor's last build, not shown because a link asked for something else. Moved to the hangar before it is overwritten. */
  displaced?: Blueprint | undefined;
  notice?: string;
}

const KEYS: readonly (readonly [string, string])[] = [
  ['CLICK', 'Select a part. Double click to zoom in on it.'], ['DRAG', 'Turn the camera'], ['RIGHT DRAG', 'Move the camera'], ['WHEEL', 'Zoom'],
  ['1  2', 'Whole unit, selected part'], ['3', 'Isometric view, on and off'], ['Q  E', 'Turn left, turn right'], ['T', 'Turntable'], ['G', 'Back to the opening angle'], ['ESC', 'Zoom out, then deselect'],
  ['SPACE', 'Hold to fire'], ['C', 'Combat mode: unfold weapons and binders'], ['A', 'Heads and turrets follow the cursor'], ['P', 'Puppet: drag limbs to bend them'],
  ['M', 'Show every mounting point'], ['S', 'Mirror edits to the other side'], ['R', 'Roll a random unit'], ['[  ]', 'Previous and next factory build'],
  ['Z  Y', 'Undo, redo'], ['H', 'Hide the interface'],
];

/** The editor around the stage. Panels live in tabs.ts, saved builds in hangar.ts. */
export class Lab {
  readonly stage: Stage;
  readonly session: Session;
  readonly hangar: Hangar;
  tab: Tab = 'PARTS';
  /** Text and tag that narrow the catalogue. */
  filter = { text: '', tag: '' };
  /** PAINT changes the selected part instead of the whole unit. */
  partOnly = false;
  /** Whether the selection is outlined and highlighted. Off until something is picked. */
  marked = false;
  /** The camera goes to whatever gets selected. */
  private follow = false;
  private mounts = false;
  /** Until when the camera keeps up with a unit that is taking its pose, in milliseconds. 0 when it stands. */
  private settling = 0;
  /** A build that came with a link, as long as nobody has changed it. */
  private guest: Blueprint | null = null;
  /** Where the camera was before it turned to find a hidden part, with its floor, and where it turned to. */
  private detour: { from: Angle; floor: number | null; to: Angle } | null = null;
  /** Dots have to be placed again. Waits for a frame, because a rebuilt unit has no positions yet. */
  private staleMarkers = false;
  /** Pointer that holds the FIRE button. */
  private trigger: number | null = null;
  /** Named angle last asked for. Empty while the camera takes the angle of the pose. */
  private angle = '';
  private folded = new Set<string>();
  private el: Record<'root' | 'tree' | 'panel' | 'tabs' | 'stats' | 'bar' | 'overlay' | 'name' | 'tag' | 'toast' | 'fps' | 'hint', HTMLElement>;
  private markers: { el: HTMLElement; object: () => Parameters<Stage['project']>[0] | undefined }[] = [];
  private liveryTimer = 0;
  private saveTimer = 0;
  private hintTimer = 0;
  private shownLivery: Livery | null = null;
  private shownPose = '';
  private shownBar = '';
  private shownProblems = new Set<string>();
  private lastError = '';
  private closeModal: () => void = () => {};

  constructor(readonly config: LabConfig, host: HTMLElement, start: Blueprint, private arrival: Arrival = {}) {
    this.session = new Session(config.registry, start);
    this.hangar = new Hangar(this);
    if (arrival.guest) this.guest = this.session.bp;
    const canvas = h('canvas', { class: 'stage', 'aria-label': `${config.noun} viewer` });
    const make = (cls: string) => h('div', { class: cls });
    this.el = {
      root: make('lab'), tree: make('tree scroll'), panel: make('panel-body scroll'), tabs: make('tabs'), stats: make('stats'), bar: make('bar'),
      overlay: make('overlay'), name: make('unit-name'), tag: make('tag'), toast: make('toast'), fps: make('fps'), hint: make('hint-line'),
    };
    const show = h('button', { class: 'show-ui', onclick: () => this.toggleUi() }, 'SHOW');
    this.el.root.append(canvas, this.el.overlay, this.header(), this.leftPanel(), h('aside', { class: 'right panel' }, this.el.tabs, this.el.panel), this.el.bar, this.el.hint, this.el.tag, show, this.el.toast);
    host.replaceChildren(this.el.root);

    this.stage = new Stage(canvas, {
      registry: config.registry, scale: config.scale, floorY: config.floorY, groundKinds: config.groundKinds, panelScale: config.panelScale ?? 1, thumbViews: config.thumbViews ?? {},
      swings: config.swings ?? [], deck: config.deck ?? { ring: config.scale * 0.62, cell: config.scale * 0.125 }, isoLight: config.isoLight ?? 'front', ...(config.scenery ? { scenery: config.scenery } : {}),
    }, {
      pick: (path, focus, at) => { if (path !== null) this.select(path); if (focus) this.focus(path, at); },
      hover: (path) => this.showHover(path),
      puppet: (changes, done) => { if (changes.length) this.session.setJoints(changes, 'puppet'); else if (done && this.tab === 'RIG') this.renderPanel(); },
      frame: () => this.onFrame(),
    });
    Object.assign(this.stage.look, config.look);
    Object.assign(this.stage.controls, config.controls);
    const back = arrival.solo ? null : this.recall();
    this.stage.resize();
    this.stage.setBlueprint(this.session.bp);
    this.strike(true);
    this.stage.selected = this.marked ? this.session.selected : null;

    this.session.on((c) => this.onChange(c));
    this.bindKeys();
    new ResizeObserver(() => this.measure()).observe(this.el.root);
    this.renderAll();
    this.measure();
    // Bones need one update before their bounds mean anything.
    this.stage.frame(0.016);
    this.goHome();
    back?.();
    this.stage.cam.snap();
    this.stage.start();
    const notice = [arrival.notice, ...this.news()].filter(Boolean).join(' ');
    if (notice) this.toast(notice);
    this.welcome();
    this.warmUp();
  }

  /* ------------------------------------ state ------------------------------------ */

  pose(id = this.session.bp.pose): Pose { return this.config.poses.find((p) => p.id === id) ?? this.config.poses[0]!; }
  kind(id: string) { return this.config.kinds[id] ?? { label: id.toUpperCase() }; }
  part(n: ResolvedNode | undefined): PartDef | undefined { return n && this.config.registry.get(n.node.part); }
  /** Name of the mount at a path, such as "Hand weapon". */
  mountName(path: string) { return (path && findSocket(this.session.resolved, path)?.def.label) || this.kind(this.config.rootKind).label; }
  /** Angle a build in this pose is best seen from. */
  private bestView(pose = this.pose()): readonly [number, number] {
    const home = this.config.views.find((v) => v.id === this.config.home)!;
    return pose.view ?? [home.yaw, home.pitch];
  }
  portrait(bp: Blueprint, size?: number) {
    const pose = this.pose(bp.pose ?? ''), [yaw, pitch] = this.bestView(pose);
    return this.stage.portrait(bp, { pose, yaw, pitch }, size);
  }

  private onChange(c: Change) {
    const { stage, session } = this;
    if (c === 'all') this.visit(null); // a new build starts from where the camera was before it went looking for a part
    if (c === 'joints' || c === 'meta' || c === 'pose') stage.refresh(session.bp);
    else stage.setBlueprint(session.bp);
    const whole = c === 'all' || c === 'history';
    if (c === 'pose' || whole) this.strike();
    this.syncLivery();
    if (c === 'structure' || whole) this.renderAll();
    else if (c === 'params') { this.renderTree(); this.renderStats(); this.staleMarkers = true; }
    else if (c === 'pose') this.renderPanel();
    this.renderHeader();
    stage.selected = this.marked ? session.selected : null;
    // The part in view may be gone, for example after an undo.
    const lost = !!stage.subject && !findSocket(session.resolved, stage.subject);
    if ((c === 'all' && this.follow) || lost) requestAnimationFrame(() => this.visit(this.follow ? session.selected : null));
    if (c === 'structure' || c === 'pose' || whole) this.settling = performance.now() + 1000;
    this.save();
  }

  /** Mistakes in part files that did not stop the app, each reported once. */
  private news() {
    const fresh = [...this.config.registry.problems, ...renderProblems].filter((p) => !this.shownProblems.has(p));
    for (const p of fresh) this.shownProblems.add(p);
    return fresh;
  }

  /** Takes up the pose of the build, with its engine setting and, unless the camera was turned by hand, its best angle. */
  private strike(snap = false) {
    const { stage } = this, { cam } = stage, pose = this.pose();
    stage.setPose(pose, snap);
    if (pose.id === this.shownPose) return;
    this.shownPose = pose.id;
    stage.controls.throttle = pose.throttle ?? 0.4;
    this.renderBar();
    if (this.angle || cam.turned || cam.iso || cam.turntable || this.follow || stage.subject !== null) return;
    cam.look(...this.bestView(pose));
    if (!snap) stage.focus(null);
  }

  private save() {
    // A link describes the build as it arrived. Drop it once edited, or a reload would undo the edits.
    const url = new URL(location.href);
    url.hash = '';
    url.searchParams.delete('preset');
    if (url.href !== location.href) history.replaceState(null, '', url);
    if (this.arrival.solo) return;
    const { displaced } = this.arrival;
    if (displaced) {
      this.arrival.displaced = undefined;
      this.setAside(displaced);
    }
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.flush(), 400);
  }

  /** Writes a build that is still waiting to be saved. */
  private flush() {
    if (!this.saveTimer) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = 0;
    this.write('current', this.session.bp);
    this.write('guest', this.session.bp === this.guest);
  }

  /** Keeps the visitor's build when something else takes its place. */
  private setAside(bp: Blueprint) { if (this.hangar.keep(bp)) this.toast(`Your last build, ${bp.name}, is in the HANGAR`); }

  write(key: string, value: unknown) {
    try { localStorage.setItem(this.key(key), JSON.stringify(value)); } catch { this.toast('This browser refused to save. Use SHARE or EXPORT JSON.'); }
  }
  read(key: string): unknown { try { return JSON.parse(localStorage.getItem(this.key(key)) ?? 'null'); } catch { return null; } }
  private key(k: string) { return `mechamecha:${this.config.id}:${k}`; }

  /** Notes how the editor is set up, so that a reload, or an edited part file, does not lose the place. */
  private remember() {
    const { stage, session } = this, { cam } = stage;
    const view = {
      tab: this.tab, selected: session.selected, symmetric: session.symmetric, marked: this.marked, follow: this.follow, mounts: this.mounts, angle: this.angle, look: stage.look, controls: { ...stage.controls, firing: false },
      cam: { ...cam.goal, target: cam.goal.target.toArray(), turned: cam.turned, subject: stage.subject, fitted: !!stage.framed, before: cam.before },
      detour: this.detour,
    };
    try { sessionStorage.setItem(this.key('view'), JSON.stringify(view)); } catch { /* nothing lost but the place */ }
  }

  /** Puts back what `remember` noted. Returns the camera half, which has to wait for the first frame. */
  private recall(): (() => void) | null {
    try {
      const v = JSON.parse(sessionStorage.getItem(this.key('view')) ?? 'null');
      if (!v) return null;
      const { stage, session } = this;
      const known = <T extends object>(into: T, from: Partial<T>) => { for (const k of Object.keys(into) as (keyof T)[]) if (typeof from[k] === typeof into[k]) into[k] = from[k]!; };
      known(stage.look, v.look);
      known(stage.controls, v.controls);
      if (TABS.includes(v.tab)) this.tab = v.tab;
      if (v.selected && findSocket(session.resolved, v.selected)) session.selected = v.selected;
      session.symmetric = v.symmetric !== false;
      this.el.root.querySelector('[data-sym]')?.classList.toggle('on', session.symmetric);
      [this.marked, this.mounts, this.follow] = [!!v.marked, !!v.mounts, !!v.follow];
      this.shownPose = this.pose().id; // keeps the engine setting
      return () => {
        const { target, turned, subject, fitted, before, ...rest } = v.cam;
        this.angle = String(v.angle);
        this.focus(subject === null || findSocket(session.resolved, subject) || subject === '' ? subject : null);
        known(stage.cam.goal, rest);
        stage.cam.goal.target.fromArray(target);
        if (!fitted) stage.framed = null; // zoomed or moved by hand
        this.detour = v.detour ?? null;
        stage.cam.turned = !!turned;
        stage.cam.before = before ?? null;
        this.renderBar();
      };
    } catch { return null; }
  }

  /** Interface colours and catalogue pictures follow the livery. Does nothing if it is still the same one. */
  private syncLivery() {
    const { livery } = this.session.bp, first = !this.shownLivery;
    if (livery === this.shownLivery) return;
    this.shownLivery = livery;
    this.el.root.style.setProperty('--accent', legible(livery.colors.glow ?? DEFAULT_COLORS.glow));
    this.el.root.style.setProperty('--warn', legible(livery.colors.hazard ?? DEFAULT_COLORS.hazard));
    if (first) return;
    clearTimeout(this.liveryTimer);
    this.liveryTimer = window.setTimeout(() => {
      this.stage.clearThumbnails();
      if (this.tab === 'PARTS') this.renderPanel();
    }, 350);
  }

  /** Part kinds that fit the selected mount. */
  accepts() {
    const { selected, resolved } = this.session;
    return (selected && findSocket(resolved, selected)?.def.accepts) || [this.config.rootKind];
  }

  select(path: string) {
    const before = this.accepts().join();
    this.session.selected = path;
    if (this.accepts().join() !== before) this.filter = { text: '', tag: '' };
    this.marked = true;
    this.stage.selected = path;
    // Unfold ancestors so the row is visible.
    for (let p = path; p; p = parentPath(p)) this.folded.delete(parentPath(p));
    this.renderTree();
    this.el.tree.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
    this.renderPanel();
    if (this.follow) this.visit(path);
  }

  mount(path: string, part: string | null) {
    this.marked = true;
    this.session.mount(path, part);
  }

  /* ------------------------------------ camera ------------------------------------ */

  focus(path: string | null, at?: Parameters<Stage['focus']>[1]) { this.stage.focus(path, at); }

  /** Goes to a part and turns until it can be seen. Going back to the whole unit undoes that turn. */
  private visit(path: string | null) {
    const { stage, detour } = this, { cam } = stage, { goal, floor } = cam, from = { yaw: goal.yaw, pitch: goal.pitch };
    if (path !== null) {
      if (stage.seek(path)) this.detour = { ...(detour ?? { from, floor }), to: { yaw: goal.yaw, pitch: goal.pitch } };
    } else {
      if (detour && detour.to.yaw === from.yaw && detour.to.pitch === from.pitch) {
        cam.turn(detour.from);
        cam.floor = detour.floor;
      }
      this.detour = null;
    }
    this.focus(path);
  }

  view(id: string) {
    const v = this.config.views.find((x) => x.id === id);
    if (!v) return;
    this.angle = id;
    this.aim(v);
  }

  private aim(v: Pick<View, 'yaw' | 'pitch' | 'fov' | 'deck'>) {
    const { cam } = this.stage;
    this.detour = null;
    cam.turntable = 0;
    if (cam.iso) cam.setIso(false);
    cam.look(v.yaw, v.pitch, v.fov, v.deck ? this.config.floorY + this.config.scale * 0.05 : null);
    this.focus(this.follow ? this.session.selected : null);
  }

  private goHome() {
    this.follow = false;
    this.angle = '';
    const [yaw, pitch] = this.bestView();
    this.aim({ yaw, pitch });
  }

  setCamera(mode: 'full' | 'part' | 'iso') {
    const { cam, subject } = this.stage;
    if (mode === 'iso') {
      const back = cam.setIso(!cam.iso, cam.turned ? 0 : this.pose().attitude?.[1]);
      if (!cam.iso && !cam.turned && !this.angle && subject === null) cam.look(...this.bestView()); // the pose may have changed meanwhile
      const { yaw, pitch } = cam.goal, { detour } = this;
      if (detour) this.detour = { ...detour, from: { ...detour.from, pitch: cam.iso || back ? detour.from.pitch : Math.min(detour.from.pitch, pitch) }, to: { yaw, pitch } };
      return this.visit(subject);
    }
    this.follow = mode === 'part';
    if (this.follow) { this.marked = true; this.stage.selected = this.session.selected; }
    this.visit(this.follow ? this.session.selected : null);
  }

  /** Turns by one step and fits the unit again, which can be a lot wider from there. */
  private turn(dir: 1 | -1) {
    this.stage.cam.step(dir);
    this.stage.reframe();
  }

  /** Tells the camera which part of the window is free of panels. */
  private measure() {
    const hidden = this.el.root.classList.contains('bare');
    const q = (s: string) => this.el.root.querySelector(s)?.getBoundingClientRect();
    const l = q('.left'), r = q('.right'), W = this.el.root.clientWidth;
    const wide = W > 760;
    // On narrow windows the right panel is a sheet along the bottom.
    const b = wide ? q('.bar') : r;
    this.stage.setInsets(hidden ? { left: 0, right: 0, top: 0, bottom: 0 } : { left: wide ? (l?.right ?? 0) : 0, right: wide && r ? W - r.left : 0, top: 44, bottom: b ? this.el.root.clientHeight - b.top : 0 });
  }

  /* ------------------------------------ frame ------------------------------------- */

  private onFrame() {
    const { stage } = this;
    if (this.staleMarkers) { this.staleMarkers = false; this.renderMarkers(); }
    if (this.config.registry.problems.length + renderProblems.length > this.shownProblems.size) {
      const news = this.news();
      if (news.length) this.toast(news.join(' '));
    }
    if (this.settling) {
      if (performance.now() < this.settling) stage.reframe();
      else if (!this.session.held) {
        this.settling = 0;
        if (this.tab === 'RIG') this.renderPanel(); // planted legs have found their angles
      }
    }
    for (const m of this.markers) {
      const o = m.object();
      if (!o) { m.el.style.display = 'none'; continue; }
      const p = stage.project(o);
      m.el.style.display = p.z < 1 ? '' : 'none';
      m.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    }
    if (this.barState() !== this.shownBar) this.renderBar();
    if (Math.random() < 0.05) this.el.fps.textContent = `${Math.round(stage.rate)} FPS  ${stage.pipeline.width}×${stage.pipeline.height}`;
  }

  private showHover(path: string | null) {
    const n = path === null ? undefined : findNode(this.session.resolved, path);
    this.el.tree.querySelectorAll('.hot').forEach((e) => e.classList.remove('hot'));
    if (!n) { this.el.tag.textContent = ''; return; }
    this.el.tag.replaceChildren(h('b', {}, this.part(n)?.name ?? ''), h('span', {}, this.mountName(n.path)));
    this.el.tree.querySelector(`[data-path="${CSS.escape(n.path)}"]`)?.classList.add('hot');
  }

  /* ------------------------------------ chrome ------------------------------------ */

  private header() {
    const button = (text: string, title: string, onclick: () => void, cls = '') => h('button', { class: cls, title, onclick }, text);
    return h('header', {},
      h('div', { class: 'brand' }, this.config.title),
      h('div', { class: 'factory' }, button('◂', 'Previous factory build ([)', () => this.factory(-1)), button('▸', 'Next factory build (])', () => this.factory(1))),
      this.el.name,
      h('nav', {},
        button('UNDO', 'Undo (Z)', () => this.session.undo()),
        button('REDO', 'Redo (Y)', () => this.session.redo()),
        button('RANDOMISE', `Roll a random ${this.config.noun} (R)`, () => this.randomise(), 'hot-btn'),
        button('HANGAR', 'Factory builds and saved units', () => this.hangar.open()),
        button('SHARE', 'Copy a link to this build', () => void this.share()),
        button('PNG', 'Save a picture', () => void this.png()),
        button('HIDE', 'Hide the interface (H)', () => this.toggleUi()),
        button('?', 'List of keys (?)', () => this.help()),
      ),
    );
  }

  private leftPanel() {
    const mirror = h('button', { class: 'tiny on', title: 'Edit both sides together (S)' }, 'MIRROR');
    mirror.onclick = () => { this.session.symmetric = !this.session.symmetric; mirror.classList.toggle('on', this.session.symmetric); this.renderPanel(); };
    mirror.dataset.sym = '';
    return h('aside', { class: 'left panel' },
      h('div', { class: 'panel-head' }, h('b', {}, 'HARDPOINTS'), h('i', {}, '構成'), mirror),
      this.el.tree, this.el.stats, this.el.fps);
  }

  private renderAll() {
    this.syncLivery();
    this.renderHeader();
    this.renderTree();
    this.renderPanel();
    this.renderStats();
    this.renderBar();
    this.staleMarkers = true;
  }

  private renderHeader() {
    const { bp } = this.session;
    if (this.el.name.contains(document.activeElement)) return;
    const field = (value: string, cls: string, label: string, max: number, set: (v: string) => void) => {
      const i = h('input', { value, class: cls, maxLength: max, spellcheck: false, 'aria-label': label });
      i.oninput = () => set(i.value);
      i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); };
      return i;
    };
    this.el.name.replaceChildren(
      field(bp.number, 'num', 'Hull number', 3, (number) => this.session.setMeta({ number })),
      field(bp.name, 'name', 'Name', 18, (name) => this.session.setMeta({ name })),
    );
  }

  private renderTree() {
    const { resolved, selected } = this.session;
    const rows: HTMLElement[] = [];
    const row = (path: string, label: string, part: PartDef | undefined, depth: number, kids: boolean) => {
      const folded = this.folded.has(path);
      rows.push(h('div', { class: `row ${path === selected && this.marked ? 'sel' : ''} ${part ? '' : 'empty'}`, style: `--d:${depth}`, data: { path } },
        kids ? h('button', { class: 'fold', 'aria-label': 'Fold', onclick: () => { if (folded) this.folded.delete(path); else this.folded.add(path); this.renderTree(); } }, folded ? '▸' : '▾') : h('span', { class: 'fold' }, '·'),
        h('button', { class: 'pick', title: part ? `${label}: ${part.name}` : `Add a ${label.toLowerCase()}`, onclick: () => { this.select(path); if (!part) this.setTab('PARTS'); }, onmouseenter: () => { this.stage.hovered = path; }, onmouseleave: () => { this.stage.hovered = null; } },
          h('span', {}, label), h('em', {}, part?.name ?? '+ ADD')),
        part && h('button', { class: 'zoom', title: 'Zoom in', 'aria-label': `Zoom to ${label}`, onclick: () => { this.select(path); this.visit(path); } }, '⌖')));
    };
    const visit = (n: ResolvedNode, depth: number) => {
      if (this.folded.has(n.path)) return;
      for (const s of n.sockets) {
        row(s.path, s.def.label, this.part(s.child ?? undefined), depth, !!s.child?.sockets.length);
        if (s.child) visit(s.child, depth + 1);
      }
    };
    row('', this.kind(this.config.rootKind).label, this.part(resolved), 0, false);
    visit(resolved, 0);
    const top = this.el.tree.scrollTop;
    keepFocus(this.el.tree, () => this.el.tree.replaceChildren(...rows));
    this.el.tree.scrollTop = top;
  }

  private renderStats() {
    const total = totalStats(this.config.registry, this.session.resolved);
    const notes = this.config.audit?.(total) ?? [];
    this.el.stats.replaceChildren(
      ...this.config.stats.map(({ key, label, max, cost }) => {
        const v = (total[key] ?? 0) * (cost ? -1 : 1);
        return h('div', { class: `stat ${v < 0 ? 'neg' : ''}` }, h('span', {}, label), h('div', { class: 'meter', style: `--v:${Math.min(1, Math.abs(v) / max)}` }), h('b', {}, Math.round(v)));
      }),
      ...notes.map((n) => h('div', { class: 'note' }, n)),
    );
  }

  /** Everything the bar shows. It is drawn again when this changes, whoever changed it. */
  private barState() {
    const { cam, controls: c, subject } = this.stage;
    return [cam.iso, cam.turntable !== 0, this.config.views.find((v) => this.isAt(v))?.id, subject === null, c.deploy, c.track, c.puppet, this.mounts].join();
  }

  /** Whether the camera stands where a named angle put it. */
  private isAt(v: View) {
    const { iso, turntable, goal } = this.stage.cam, off = Math.abs(((goal.yaw - v.yaw) % 360 + 540) % 360 - 180);
    return this.angle === v.id && !iso && !turntable && off < 0.5 && (!!v.deck || Math.abs(goal.pitch - v.pitch) < 0.5);
  }

  private renderBar() {
    if (!this.stage) return;
    const { cam, controls, subject } = this.stage;
    this.shownBar = this.barState();
    const btn = (text: string, on: boolean, fn: () => void, title = '') => h('button', { class: on ? 'on' : '', onclick: fn, title }, text);
    const fire = h('button', { class: `fire ${controls.firing ? 'on' : ''}`, title: 'Hold to fire (Space)' }, 'FIRE');
    fire.onpointerdown = (e) => { fire.setPointerCapture(e.pointerId); this.trigger = e.pointerId; this.fire(true); }; // bindKeys has the release
    const mini = (label: string, value: number, max: number, set: (v: number) => void) => {
      const i = h('input', { type: 'range', min: '0', max: String(max), step: '0.01', 'aria-label': label });
      i.value = String(value);
      const paint = () => i.style.setProperty('--f', `${(Number(i.value) / max) * 100}%`);
      paint();
      i.oninput = () => { set(Number(i.value)); paint(); };
      return h('label', { class: 'mini' }, label, i);
    };
    keepFocus(this.el.bar, () => this.el.bar.replaceChildren(
      h('div', { class: 'group' }, h('i', {}, 'CAMERA'),
        btn('FULL', subject === null, () => this.setCamera('full'), 'Whole unit (1)'),
        btn('PART', subject !== null, () => this.setCamera(subject === null ? 'part' : 'full'), 'Zoom in on the selected part (2)'),
        btn('ISO', cam.iso, () => this.setCamera('iso'), 'Locked isometric view (3). Q and E turn it.')),
      h('div', { class: 'group' }, h('i', {}, 'ANGLE'),
        btn('◂', false, () => this.turn(-1), 'Turn left (Q)'),
        ...this.config.views.map((v) => btn(v.label, this.isAt(v), () => this.view(v.id))),
        btn('▸', false, () => this.turn(1), 'Turn right (E)'),
        btn('SPIN', cam.turntable !== 0, () => this.spin(), 'Turntable (T)')),
      h('div', { class: 'group' }, h('i', {}, 'SYSTEMS'),
        btn('COMBAT', controls.deploy, () => this.flip('deploy'), 'Unfold weapons and binders (C)'),
        btn('TRACK', controls.track, () => this.flip('track'), 'Heads and turrets follow the cursor (A)'),
        btn('PUPPET', controls.puppet, () => this.flip('puppet'), 'Drag limbs to pose them (P)'),
        btn('MOUNTS', this.mounts, () => this.showMounts(), 'Show every mounting point (M)'),
        fire),
      h('div', { class: 'group' }, h('i', {}, 'OUTPUT'),
        mini('THRUST', controls.throttle, 1, (v) => { controls.throttle = v; }),
        mini('REACTOR', controls.power, 1.6, (v) => { controls.power = v; })),
    ));
  }

  private spin() {
    if (this.stage.cam.iso) this.toast('The isometric view does not spin. Q and E turn it.');
    this.stage.cam.spin();
  }

  flip(k: 'deploy' | 'track' | 'puppet') {
    const { controls } = this.stage;
    controls[k] = !controls[k];
    if (k === 'deploy') this.settling = performance.now() + 1500; // unfolding takes room
    if (k === 'puppet') {
      this.renderMarkers();
      this.hint(controls.puppet ? 'Drag a limb to bend it. Drag empty space to turn. RIG has a slider for every joint.' : '');
    }
    if (this.tab === 'RIG') this.renderPanel();
  }

  private showMounts() { this.mounts = !this.mounts; this.renderMarkers(); }

  /** Dots over the picture: mounting points to click, and joints to show what PUPPET can bend. */
  private renderMarkers() {
    this.markers = [];
    const { stage, session } = this;
    stage.handles = [];
    if (stage.controls.puppet) {
      const seen: { x: number; y: number; z: number }[] = [], near = this.config.scale * 0.03;
      for (const j of stage.unit.instances.flatMap((i) => i.joints)) {
        const [x, y, z] = j.bone.object.matrixWorld.elements.slice(12) as [number, number, number];
        // Shoulders and hips are several joints in one place. One dot will do.
        if (!pullable(j.def) || seen.some((p) => Math.hypot(p.x - x, p.y - y, p.z - z) < near)) continue;
        seen.push({ x, y, z });
        const { path } = j.inst, bone = j.inst.bones.indexOf(j.bone);
        stage.handles.push({ path, bone });
        this.markers.push({ el: h('div', { class: 'marker joint' }), object: () => stage.unit.byPath.get(path)?.bones[bone]?.object });
      }
    }
    if (this.mounts) {
      const visit = (n: ResolvedNode) => n.sockets.forEach((s) => {
        const el = h('button', { class: `marker ${s.child ? '' : 'open'} ${s.path === session.selected ? 'sel' : ''}`, title: `${s.def.label}: ${this.part(s.child ?? undefined)?.name ?? 'empty'}`, 'aria-label': s.def.label, onclick: () => { this.select(s.path); this.setTab('PARTS'); this.renderMarkers(); } });
        this.markers.push({ el, object: () => stage.unit.socketObject(s.path) });
        if (s.child) visit(s.child);
      });
      visit(session.resolved);
    }
    this.el.overlay.replaceChildren(...this.markers.map((m) => m.el));
  }

  setTab(t: Tab) { this.tab = t; this.renderPanel(); }

  renderPanel() {
    const { panel, tabs } = this.el;
    keepFocus(tabs, () => tabs.replaceChildren(...TABS.map((t) => h('button', { class: t === this.tab ? 'on' : '', onclick: () => this.setTab(t) }, t))));
    const top = panel.scrollTop, same = panel.dataset.tab === this.tab && panel.dataset.path === this.session.selected;
    const body = panels[this.tab](this);
    keepFocus(panel, () => panel.replaceChildren(...body));
    panel.dataset.tab = this.tab;
    panel.dataset.path = this.session.selected;
    panel.scrollTop = same ? top : 0;
  }

  /* ------------------------------------ actions ------------------------------------ */

  randomise(seed?: string) { this.session.randomise(this.config, seed); }

  /** Steps through the factory builds, starting from the one on display. */
  factory(dir: 1 | -1) {
    const { presets } = this.config, i = presets.findIndex((p) => p.name === this.session.bp.name);
    const next = presets[i < 0 ? (dir > 0 ? 0 : presets.length - 1) : (i + dir + presets.length) % presets.length]!;
    this.session.load(next);
  }

  fire(on: boolean) {
    const { controls, unit } = this.stage;
    if (on && !controls.firing && !unit.instances.some((i) => i.fx.some((f) => f.def.kind === 'muzzle'))) this.toast('Nothing on this build fires. Mount a weapon first.');
    controls.firing = on;
    this.el.root.classList.toggle('firing', on); // the panels fade, because shots cross them
    this.el.bar.querySelector('.fire')?.classList.toggle('on', on);
  }

  resetLook() {
    Object.assign(this.stage.look, DEFAULT_LOOK, this.config.look);
    this.stage.resize();
    this.renderPanel();
  }

  toggleUi() { this.el.root.classList.toggle('bare'); this.measure(); if (this.el.root.classList.contains('bare') && !matchMedia('(pointer: coarse)').matches) this.toast('Press H to bring the interface back'); }

  toast(text: string) {
    const { toast } = this.el;
    toast.textContent = text;
    toast.style.animationDuration = `${Math.max(2.6, text.length * 0.07)}s`;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
  }

  /** A line above the bar that stays until it is replaced. */
  private hint(text: string) { clearTimeout(this.hintTimer); this.el.hint.textContent = text; }

  /** Says how to get around, once. */
  private welcome() {
    if (this.read('seen') || this.stage.controls.puppet) return;
    this.hint('Click a part to change it. Drag to turn. Scroll to zoom. R: random unit. ?: all keys.');
    const done = () => { this.hintTimer = window.setTimeout(() => this.hint(''), 5000); this.write('seen', true); };
    addEventListener('pointerdown', done, { once: true });
  }

  /** Opens a dialog. Returns the function that closes it. */
  modal(label: string, jp: string, ...body: (HTMLElement | false)[]) {
    this.closeModal();
    const before = document.activeElement as HTMLElement | null, byKey = !!before?.matches(':focus-visible');
    // Focus goes back only for keyboard users who closed it themselves. On a button, Space would press that instead of firing.
    const close = (restore = false) => { box.remove(); this.closeModal = () => {}; if (restore && byKey) before?.focus({ preventScroll: true }); };
    // On pointerdown, so that selecting text and letting go outside does not close it.
    const box = h('div', { class: 'modal', role: 'dialog', ariaModal: 'true', ariaLabel: label, onpointerdown: (e) => { if (e.target === box) close(true); } },
      h('div', { class: 'panel sheet scroll', tabIndex: -1 },
        h('div', { class: 'section' }, h('b', {}, label), h('span', {}, jp), h('div', { class: 'grow' }), h('button', { class: 'tiny', onclick: () => close(true), 'aria-label': 'Close' }, '×')),
        ...body));
    this.closeModal = () => close(true);
    this.el.root.append(box);
    box.querySelector<HTMLElement>('.sheet')!.focus();
    return close;
  }

  private help() { this.modal('CONTROLS', '操作', h('dl', { class: 'keys' }, ...KEYS.flatMap(([k, text]) => [h('dt', {}, k), h('dd', {}, text)]))); }

  private async share() {
    const url = `${location.origin}${location.pathname}#u=${await encodeBlueprint(this.session.bp)}`;
    history.replaceState(null, '', url);
    try { await navigator.clipboard.writeText(url); this.toast('Link copied'); } catch { this.toast('Link is in the address bar'); }
  }

  private async png() {
    const a = h('a', { href: URL.createObjectURL(await this.stage.snapshot()), download: `${this.session.bp.name || this.config.noun}.png` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /** Opens a build that came from outside and says what could not be shown. */
  open(bp: Blueprint) {
    if (!this.config.registry.get(bp.root.part)) throw new Error(`this catalogue has no "${bp.root.part}"`);
    this.session.load(bp);
    const lost = lostParts(this.config.registry, bp);
    if (lost) this.toast(lost);
  }

  attempt(what: string, fn: () => void) {
    try { fn(); return true; } catch (e) { this.toast(`Could not ${what}: ${(e as Error).message}`); return false; }
  }

  private bindKeys() {
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== 'range' && e.target.type !== 'color');
    const keys: Record<string, () => void> = {
      1: () => this.setCamera('full'), 2: () => this.setCamera('part'), 3: () => this.setCamera('iso'),
      q: () => this.turn(-1), e: () => this.turn(1), t: () => this.spin(), g: () => this.goHome(), f: () => this.visit(this.session.selected),
      h: () => this.toggleUi(), r: () => this.randomise(), '[': () => this.factory(-1), ']': () => this.factory(1), '?': () => this.help(),
      c: () => this.flip('deploy'), a: () => this.flip('track'), p: () => this.flip('puppet'), m: () => this.showMounts(),
      s: () => this.el.root.querySelector<HTMLElement>('[data-sym]')?.click(),
      z: () => this.session.undo(), y: () => this.session.redo(),
      Escape: () => {
        if (this.stage.subject !== null) return this.setCamera('full');
        this.marked = false;
        this.stage.selected = null;
        this.renderTree();
      },
    };
    addEventListener('keydown', (e) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (this.el.root.querySelector('.modal')) { if (key === 'Escape') this.closeModal(); return; }
      if (typing(e) || e.altKey) return;
      if (e.code === 'Space') {
        if (e.target instanceof HTMLButtonElement) return; // Space presses the focused button
        e.preventDefault();
        if (!e.repeat) this.fire(true);
        return;
      }
      if (e.metaKey || e.ctrlKey) {
        const redo = (key === 'z' && e.shiftKey) || (key === 'y' && e.ctrlKey);
        if (redo) this.session.redo(); else if (key === 'z') this.session.undo(); else return;
        e.preventDefault();
        return;
      }
      keys[key]?.();
    });
    addEventListener('keyup', (e) => { if (e.code === 'Space') this.fire(false); });
    addEventListener('blur', () => this.fire(false));
    addEventListener('pagehide', () => { if (!this.arrival.solo) { this.flush(); this.remember(); } });
    // Everything between press and release is one undo step.
    addEventListener('pointerdown', () => this.session.hold(true), true);
    for (const up of ['pointerup', 'pointercancel'] as const) addEventListener(up, (e) => {
      this.session.hold(false);
      if (e.pointerId === this.trigger) { this.trigger = null; this.fire(false); }
    });
    // A clicked button should not keep focus, or Space would press it again instead of firing. After a redraw, the button
    // or search box that took its place has the focus.
    this.el.root.addEventListener('click', (e) => {
      const now = document.activeElement as HTMLElement | null;
      if (e.detail > 0 && (e.target as HTMLElement).closest('button:not(.ask)') && !now?.closest('.modal')) now?.blur();
    });
    addEventListener('hashchange', () => {
      if (!location.hash.startsWith('#u=')) return;
      decodeBlueprint(location.hash.slice(3)).then((bp) => {
        const mine = this.session.bp, own = mine !== this.guest, same = sameBuild(mine, bp);
        this.open(bp);
        if (own && same) return; // the visitor's own link
        this.guest = bp;
        if (own) this.setAside(mine);
      }).catch(() => this.toast('That link does not hold a readable build'));
    });
    addEventListener('error', (e) => {
      if (!e.message || e.message === this.lastError || e.message.startsWith('ResizeObserver')) return;
      this.lastError = e.message;
      this.toast(e.message);
    });
  }

  /** Works out what every part does while nothing else is going on, so that lists and searches are quick. */
  private warmUp() {
    const { registry } = this.config, todo = registry.all().map((p) => p.id);
    const next = () => { const id = todo.shift(); if (id) { registry.does(id); setTimeout(next, 40); } };
    setTimeout(next, 1500);
  }

  /** Path of the mirrored mount, whether or not it holds the same part. */
  twin(path: string) { const t = mirrorPath(this.session.resolved, path); return t && findSocket(this.session.resolved, t) ? t : null; }
}

export const lostParts = (reg: PartRegistry, bp: Blueprint) => {
  const ids = missingParts(reg, bp.root);
  return ids.length ? `Left out, not in this catalogue: ${ids.join(', ')}` : '';
};
