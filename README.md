# T‑Shirt Try‑On MVP (Web + API) — GitHub Codespaces Ready

這是一個「最小可行性產品（MVP）」：手機/桌面瀏覽器上傳照片、選擇 T 恤，後端做簡單合成並回傳結果圖。

> 目標：先驗證流程與商業可行性。第一版不追求布料皺褶與 3D，只做「可控的合成」。

---

## 在 GitHub Codespaces 啟動

1. 把整個專案推到 GitHub repo
2. 點 **Code → Codespaces → Create codespace**
3. 等待 postCreateCommand 安裝完成
4. 開啟 `start-dev.sh` 或在 Terminal 執行：

```bash
./start-dev.sh
```

5. Codespaces 右下角 **Ports** 面板會出現：
   - `5173` (web)
   - `8000` (api)

打開 `5173` 的網址即可使用 Web 介面。

---

## 本機啟動（可選）

### API
```bash
cd api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Web
```bash
cd web
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

---

## 目前功能
- 上傳照片（jpg/png）
- 選擇內建 T 恤素材（3 款）
- 調整：位置 X/Y、縮放、旋轉
- 伺服器合成 → 回傳結果圖 URL（可下載/分享）

---

## 下一步可升級方向（建議順序）
1. 人像分割（遮擋手臂、頭髮）
2. 自動肩膀定位（姿態偵測）
3. TPS 變形（更貼合身形）
4. 金流/導購按鈕（變現）
