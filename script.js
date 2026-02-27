// ⑧ GASのURL
const API_URL = "https://script.google.com/macros/s/AKfycbxUaVrkQ7-Drdw4akhTAomD7fyUFb6ILjquafS_oh8J4gysohaPFUz_u44ASQ9NLYGl/exec";

let words = [];
let filteredWords = [];
let currentIndex = 0;
let isFilterWeak = false;

// ③ 自動音声再生
function speak(text) {
    window.speechSynthesis.cancel();
    const uttr = new SpeechSynthesisUtterance(text);
    uttr.lang = 'en-US';
    uttr.rate = 0.9;
    window.speechSynthesis.speak(uttr);
}

// データの読み込み
async function loadWords() {
    try {
        const res = await fetch(`${API_URL}?action=get`);
        words = await res.json();
        applyFilter();
    } catch (e) {
        console.error("データの取得に失敗しました", e);
        document.getElementById('stats').innerText = "接続エラー。URLを確認してね。";
    }
}

// フィルター切り替え
function toggleFilter() {
    isFilterWeak = !isFilterWeak;
    const btn = document.getElementById('filter-btn');
    if (btn) {
        btn.innerText = isFilterWeak ? "📖 全て表示" : "🔥 苦手のみ";
        btn.style.background = isFilterWeak ? "#4a90e2" : "#ff4b2b";
    }
    currentIndex = 0;
    applyFilter();
}

// フィルター適用
function applyFilter() {
    if (isFilterWeak) {
        filteredWords = words.filter(w => String(w.isWeak) === "true" || w.isWeak === true);
    } else {
        filteredWords = [...words];
    }
    render();
}

// 画面表示の更新
function render() {
    const statsElem = document.getElementById('stats');
    const enElem = document.getElementById('display-en');
    const jpElem = document.getElementById('display-jp');
    const progElem = document.getElementById('progress');
    const listElem = document.getElementById('word-list');

    if (filteredWords.length === 0) {
        enElem.innerText = isFilterWeak ? "苦手なし！" : "登録なし";
        jpElem.innerText = "単語を追加してね";
        statsElem.innerText = "表示できる単語がありません";
        progElem.style.width = "0%";
        listElem.innerHTML = "";
        return;
    }

    const current = filteredWords[currentIndex];
    enElem.innerText = current.en;
    jpElem.innerText = current.jp;
    document.getElementById('card-obj').classList.remove('is-flipped');
    
    // ⑦ 進捗視覚化
    const totalWeak = words.filter(w => String(w.isWeak) === "true" || w.isWeak === true).length;
    const modeName = isFilterWeak ? "【苦手特訓】" : "";
    statsElem.innerText = `${modeName} ${currentIndex + 1}/${filteredWords.length} (全苦手: ${totalWeak})`;
    
    const progressPercent = ((currentIndex + 1) / filteredWords.length) * 100;
    progElem.style.width = `${progressPercent}%`;

    // ⑥ 一覧更新
    listElem.innerHTML = filteredWords.map(w => `
        <div class="list-item" style="${(String(w.isWeak)==='true')?'border-left:4px solid #ff4b2b; padding-left:5px;':''}">
            <strong>${w.en}</strong>: ${w.jp}
        </div>`).join('');
    
    speak(current.en);
}

// ナビゲーション
function next() {
    if (filteredWords.length === 0) return;
    currentIndex = (currentIndex + 1) % filteredWords.length;
    render();
}
function prev() {
    if (filteredWords.length === 0) return;
    currentIndex = (currentIndex - 1 + filteredWords.length) % filteredWords.length;
    render();
}
function flipCard() {
    document.getElementById('card-obj').classList.toggle('is-flipped');
}

// 単語追加（一括対応）
async function addNewWord() {
    const input = document.getElementById('new-word-input');
    const val = input.value.trim();
    if(!val) return;

    const formattedVal = val.replace(/\n/g, ',');
    input.value = "追加中...";
    input.disabled = true;
    
    try {
        await fetch(`${API_URL}?action=add&en=${encodeURIComponent(formattedVal)}`);
        input.value = "";
    } catch (e) {
        alert("追加に失敗しました");
    } finally {
        input.disabled = false;
        loadWords();
    }
}

// 意味の修正
async function editMeaning() {
    if (filteredWords.length === 0) return;
    const current = filteredWords[currentIndex];
    const newJp = prompt("正しい意味を入力:", current.jp);
    if (newJp === null || newJp === current.jp) return;

    current.jp = newJp;
    render();
    document.getElementById('card-obj').classList.add('is-flipped');

    await fetch(`${API_URL}?action=edit&id=${current.id}&jp=${encodeURIComponent(newJp)}`);
    loadWords(); // 背景で全データを同期
}

// 苦手登録の切り替え
async function toggleWeak() {
    if (filteredWords.length === 0) return;
    const current = filteredWords[currentIndex];
    const newStatus = !(String(current.isWeak) === "true" || current.isWeak === true);
    
    current.isWeak = newStatus;
    // 元の配列(words)内も更新しておく
    const target = words.find(w => w.id === current.id);
    if(target) target.isWeak = newStatus;

    render();

    try {
        await fetch(`${API_URL}?action=update&id=${current.id}&isWeak=${newStatus}`);
    } catch (e) {
        console.error("保存失敗");
    }
}

// 起動
loadWords();