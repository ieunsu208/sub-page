const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// 필터_정리.txt: 필터별 상품
const FILTERS = {
  scent: {
    "#유자·시트러스": ["유자 청송", "놋쇠 마패 롤온 오일", "밀도 3종 디스커버리 킷"],
    "#적송·홍화": ["유자 청송", "적송 홍화", "달맞이꽃 야화", "매화 설원", "치자 노을", "놋쇠 마패 롤온 오일", "흑도자기 룸 & 패브릭 미스트", "밀도 3종 디스커버리 킷"],
    "#백단·침향우디": ["백단 묵향", "침향 흑호", "방짜유기 마패 인센스 스틱", "밀도 3종 디스커버리 킷", "옻칠 오동나무 3마패 세트"],
  },
  moment: {
    "출근 전 아침": ["유자 청송", "백합 한지", "옥로 다원", "자개 영롱", "밀도 3종 디스커버리 킷"],
    "나른한 오후": ["옥로 다원", "적송 홍화", "치자 노을", "놋쇠 마패 롤온 오일", "밀도 3종 디스커버리 킷"],
    "저녁 모임": ["달맞이꽃 야화", "치자 노을", "백단 묵향", "침향 흑호", "궁중 향낭", "밀도 3종 디스커버리 킷", "옻칠 오동나무 3마패 세트"],
    "서재에 어울리는 향": ["매화 설원", "흑도자기 룸 & 패브릭 미스트", "방짜유기 마패 인센스 스틱"],
    "공간 훈향": ["흑도자기 룸 & 패브릭 미스트", "방짜유기 마패 인센스 스틱"],
  },
};

const tabs = $$("[data-filter]");
const sections = $$("[data-category]");
const count = $(".filters__count");
const resetButton = $(".filters__reset");
const normalize = (text) => text.toLowerCase().replace(/\s+/g, "");

// 카테고리_정리.txt: 카테고리 순서
const CATEGORIES = ["mapae-1", "mapae-2", "mapae-3", "wellness", "gift"];

// 필터를 적용했을 때 보여줄 상품 카드. 디스커버리 킷·괄사 기프트 세트는 전용 카드를 쓴다
const results = $(".results");
const filterCards = $("#filter-cards").content;
const products = $$("[data-product]")
  .map((element) => {
    const name = element.dataset.product;
    const source = $(`[data-product="${name}"]`, filterCards) || element;
    const card = source.cloneNode(true);
    // 검색 대상: 상품명, 향조(대표 향), 노트
    const scents = Object.keys(FILTERS.scent).filter((scent) => FILTERS.scent[scent].includes(name));
    const texts = [name, ...scents, ...$$("[data-search]", card).map((node) => node.textContent)].map(normalize);
    return { name, card, texts, category: element.closest("[data-category]").dataset.category };
  })
  .sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));

// 필터가 없으면 카테고리 섹션을, 있으면 조건을 모두 만족하는 상품 카드를 보여준다
let category = "all";
const none = { scent: "", moment: "", search: "" };
let applied = { ...none };

let updateMotion = () => {};

const render = () => {
  const word = normalize(applied.search);
  const filtered = Boolean(applied.scent || applied.moment || word);
  const inCategory = (name) => category === "all" || name === category;
  const visible = products.filter((product) =>
    inCategory(product.category) &&
    ["scent", "moment"].every((group) => !applied[group] || FILTERS[group][applied[group]].includes(product.name)) &&
    (!word || product.texts.some((text) => text.includes(word))));

  $("main").classList.toggle("is-filtered", filtered);
  results.hidden = !filtered;
  resetButton.hidden = !filtered;
  results.replaceChildren(...(filtered ? visible.map((product) => product.card) : []));
  sections.forEach((section) => { section.hidden = filtered || !inCategory(section.dataset.category); });
  const first = sections.find((section) => !section.hidden);
  sections.forEach((section) => section.classList.toggle("is-first", section === first));
  tabs.forEach((tab) => {
    const on = tab.dataset.filter === category;
    tab.classList.toggle("tab--on", on);
    tab.setAttribute("aria-pressed", on);
  });
  count.textContent = `총 ${visible.length}개`;
  updateMotion();
};

tabs.forEach((tab) => tab.addEventListener("click", () => {
  category = tab.dataset.filter;
  render();
}));

// 필터 메뉴: Filters를 누르면 왼쪽에서 나타난다
const drawer = $(".drawer");
const panel = $(".drawer__panel");
const opener = $(".filters__button");
const search = $(".drawer__search");
const options = $$("[data-group]", panel);

const fill = (state) => {
  search.value = state.search;
  options.forEach((option) => option.setAttribute("aria-pressed", state[option.dataset.group] === option.dataset.value));
};
const read = () => {
  const state = { ...none, search: search.value.trim() };
  options.forEach((option) => {
    if (option.getAttribute("aria-pressed") === "true") state[option.dataset.group] = option.dataset.value;
  });
  return state;
};
const isOpen = () => drawer.classList.contains("is-open");
const setOpen = (open) => {
  if (open) fill(applied);
  drawer.classList.toggle("is-open", open);
  panel.inert = !open;
  opener.setAttribute("aria-expanded", open);
  (open ? panel : opener).focus({ preventScroll: true });
};

opener.addEventListener("click", () => setOpen(!isOpen()));
$(".drawer__close").addEventListener("click", () => setOpen(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && isOpen()) setOpen(false);
});
document.addEventListener("click", (event) => {
  if (isOpen() && !panel.contains(event.target) && !opener.contains(event.target)) setOpen(false);
});

options.forEach((option) => option.addEventListener("click", () => {
  options.filter((other) => other.dataset.group === option.dataset.group)
    .forEach((other) => other.setAttribute("aria-pressed", other === option));
}));

// 상품 보기: 고른 조건을 적용하고 닫는다
panel.addEventListener("submit", (event) => {
  event.preventDefault();
  applied = read();
  render();
  setOpen(false);
});

// 필터 초기화: 조건을 비우고 바로 적용한다 (필터 메뉴 안, Filters 옆 버튼)
const reset = () => {
  applied = { ...none };
  fill(applied);
  render();
};
$(".drawer__reset").addEventListener("click", reset);
resetButton.addEventListener("click", () => {
  reset();
  opener.focus({ preventScroll: true });
});

// 애니메이션: Figma `서브 애니메이션` 섹션의 주석. 움직임 줄이기 설정이면 정지된 화면 그대로 보인다
if (document.documentElement.classList.contains("motion")) {
  // 화면에 들어오면 재생하고 그대로 유지한다. 그 섹션이 화면에서 완전히 벗어나거나
  // 숨겨지면 되돌려, 다시 볼 때 또 재생한다.
  const watched = [];
  const watch = (element, enter, onEnter, own = false) => watched.push({ element, enter, onEnter, own, section: element.closest("section, footer"), active: false });
  // 이동(translate) 중인 위치에 영향받지 않도록 레이아웃 좌표로 판단한다
  const layoutTop = (element) => {
    let top = 0;
    for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
    return top - scrollY;
  };
  updateMotion = () => {
    const vh = innerHeight;
    // 페이지 맨 아래에서는 기준선에 닿지 않아도 보이는 것은 모두 나타난다
    const atEnd = scrollY + vh >= document.documentElement.scrollHeight - 2;
    watched.map((item) => {
      const top = layoutTop(item.element);
      const sectionTop = layoutTop(item.section);
      const bottom = top + item.element.offsetHeight;
      // own: 섹션이 아니라 그 요소가 화면에서 벗어나면 되돌려, 올릴 때도 내릴 때도 보이는 순간 재생한다
      const [from, to] = item.own ? [top, bottom] : [sectionTop, sectionTop + item.section.offsetHeight];
      const gone = item.section.hidden || from >= vh || to <= 0;
      const entered = top < vh * (atEnd ? 1 : item.enter) && bottom > vh * .05;
      return { item, gone, entered };
    }).forEach(({ item, gone, entered }) => {
      if (!item.active && !gone && entered) {
        item.active = true;
        item.onEnter();
        item.element.classList.add("is-in");
      } else if (item.active && gone) {
        item.active = false;
        item.element.classList.remove("is-in");
      }
    });
  };
  // 여러 개가 한꺼번에 들어와도 gap 간격을 두고 하나씩 나타난다
  const watchInOrder = (elements, enter, gap, startAt = () => 0, own = false) => {
    let last = -Infinity;
    elements.forEach((element) => watch(element, enter, () => {
      const now = performance.now();
      last = Math.max(now, last + gap, startAt());
      element.style.setProperty("--seq-delay", `${Math.round(last - now)}ms`);
    }, own));
  };

  // 배너: 스크롤을 내릴 때도 올릴 때도 재생
  ["kit", "gift"].forEach((name) => {
    const items = ["title", "desc", "coupon", "product", "more"].map((part) => $(`.${name}__${part}`)).filter(Boolean);
    watchInOrder(items, .92, 100, () => 0, true);
  });
  // 마패: 제목이 나타나자마자 사진과 상품이 윗줄부터 좌→우로 하나씩 나온다
  $$(".mapae").forEach((section) => {
    let start = 0;
    watch(section, .75, () => { start = performance.now() + 150; });
    const photo = $(".mapae__photo", section);
    const items = $$(".card", section);
    items.splice(section.classList.contains("mapae--2") ? 0 : 2, 0, photo);
    watchInOrder(items, .75, 200, () => start);
  });
  watch($(".footer"), .7, () => {});
  watchInOrder($$(".wellness .card, .wellness__photo"), .88, 250);

  let frame = 0;
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; updateMotion(); });
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  addEventListener("load", schedule);
}

render();
