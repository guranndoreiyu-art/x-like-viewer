const filterFolder = document.getElementById("filterFolder");
const sortOrder = document.getElementById("sortOrder");
const itemList = document.getElementById("itemList");
const statusEl = document.getElementById("status");

// Supabase Edge Function「viewer」のURL（フルパス）。例:
// "https://xxxx.supabase.co/functions/v1/viewer"
// ※ viewer.html を GitHub Pages 等に置く場合、相対パス ./viewer では動かないので必ずここを埋める。
const VIEWER_API_URL = "https://unrqoupcsweoltdyanxd.supabase.co/functions/v1/viewer";

let snapshot = {
  folders: [],
  items: []
};

function getQueryKey() {
  const url = new URL(window.location.href);
  return url.searchParams.get("key") || "";
}

function safeText(s) {
  return typeof s === "string" ? s.trim() : "";
}

function getSummaryText(item) {
  const body = safeText(item.text);
  const cardTitle = safeText(item.title);
  if (body) return body.slice(0, 80);
  if (cardTitle) return cardTitle.slice(0, 80);
  return "(本文なし)";
}

function render() {
  if (!snapshot) return;

  const folder = filterFolder.value || "__all__";
  const sortValue = sortOrder.value || "addedAsc";

  itemList.innerHTML = "";

  const items = (snapshot.items || [])
    .filter((it) => {
      if (folder === "__all__") return true;
      return it.folder === folder;
    })
    .sort((a, b) => {
      const aSaved = new Date(a.savedAt).getTime();
      const bSaved = new Date(b.savedAt).getTime();
      const aTweet = a.tweetAt ? new Date(a.tweetAt).getTime() : aSaved;
      const bTweet = b.tweetAt ? new Date(b.tweetAt).getTime() : bSaved;

      if (sortValue === "addedAsc") return aSaved - bSaved;
      if (sortValue === "tweetAsc") return aTweet - bTweet;
      if (sortValue === "tweetDesc") return bTweet - aTweet;
      return aSaved - bSaved;
    });

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "item-row";

    const top = document.createElement("div");
    top.className = "row";

    const thumbUrl = safeText(item.thumbnailUrl);
    if (thumbUrl) {
      const img = document.createElement("img");
      img.className = "thumb";
      img.src = thumbUrl;
      img.alt = item.title || "thumbnail";
      img.loading = "lazy";
      top.appendChild(img);
    }

    const content = document.createElement("div");
    content.className = "content";

    const folderLine = document.createElement("div");
    folderLine.className = "folder";
    folderLine.textContent = `フォルダ: ${item.folder}`;

    const summary = document.createElement("div");
    summary.className = "summary";
    summary.textContent = getSummaryText(item);

    const url = document.createElement("div");
    url.className = "url";
    url.textContent = item.url;

    content.appendChild(folderLine);
    content.appendChild(summary);
    content.appendChild(url);
    top.appendChild(content);
    li.appendChild(top);

    li.addEventListener("click", () => {
      try {
        window.open(item.url, "_blank", "noreferrer");
      } catch {
        // ignore
      }
    });

    itemList.appendChild(li);
  }
}

function renderFolderOptions() {
  const folders = snapshot.folders || [];

  const selected = filterFolder.value || "__all__";
  filterFolder.innerHTML = "";

  const allOption = document.createElement("option");
  allOption.value = "__all__";
  allOption.textContent = "すべてのフォルダ";
  filterFolder.appendChild(allOption);

  for (const f of folders) {
    const opt = document.createElement("option");
    opt.value = f;
    opt.textContent = f;
    filterFolder.appendChild(opt);
  }

  if (selected !== "__all__" && !folders.includes(selected)) {
    filterFolder.value = "__all__";
  } else {
    filterFolder.value = selected;
  }
}

async function load() {
  const key = getQueryKey();
  if (!key) {
    statusEl.textContent = "keyが不足しています。";
    return;
  }
  if (!VIEWER_API_URL) {
    statusEl.textContent = "VIEWER_API_URL を viewer.js に設定してください。";
    return;
  }

  statusEl.textContent = "読み込み中...";
  const res = await fetch(`${VIEWER_API_URL}?key=${encodeURIComponent(key)}`);
  if (!res.ok) {
    statusEl.textContent = `読み込みに失敗しました (${res.status})`;
    return;
  }
  const data = await res.json();
  if (!data?.ok) {
    statusEl.textContent = `読み込みに失敗しました: ${data?.error || "unknown error"}`;
    return;
  }

  snapshot = data.snapshot || { folders: [], items: [] };

  renderFolderOptions();
  render();
  statusEl.textContent = "";
}

filterFolder.addEventListener("change", render);
sortOrder.addEventListener("change", render);

load().catch(() => {
  statusEl.textContent = "通信エラーが発生しました。";
});

