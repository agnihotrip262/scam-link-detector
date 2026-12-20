let lastReportText = "";
const HISTORY_KEY = "scamDetectorHistory";

function testSample(sampleUrl) {
    document.getElementById("urlInput").value = sampleUrl;
    analyzeLink();
}

function analyzeLink() {
    const rawInput = document.getElementById("urlInput").value.trim();
    const resultBox = document.getElementById("resultBox");
    const statusText = document.getElementById("statusText");
    const riskScoreEl = document.getElementById("riskScore");
    const progressFill = document.getElementById("progressFill");
    const detectedUrlEl = document.getElementById("detectedUrl");
    const reasonsList = document.getElementById("reasonsList");

    if (!rawInput) {
        alert("Pehle koi link ya message paste karein!");
        return;
    }

    const urlMatch = rawInput.match(/(https?:\/\/[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}[^\s]*)/);
    const urlToCheck = urlMatch ? urlMatch[0] : rawInput;
    const lowerUrl = urlToCheck.toLowerCase();

    let risk = 0;
    const reasons = [];

    if (lowerUrl.startsWith("http://")) {
        risk += 25;
        reasons.push("Warning: Yeh link http:// use kar raha hai (HTTPS lock nahi hai).");
    } else if (lowerUrl.startsWith("https://")) {
        reasons.push("Safe: Link mein HTTPS security certificate maujood hai.");
    } else {
        risk += 10;
        reasons.push("Info: Link mein https:// protocol missing hai.");
    }

    const riskyTLDs = [".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq", ".click", ".loan", ".win", ".buzz"];
    if (riskyTLDs.some(function(tld) { return lowerUrl.includes(tld); })) {
        risk += 30;
        reasons.push("Danger: Ismein suspicious domain extension (.xyz, .top, .tk) ka use hua hai.");
    }

    const scamWords = ["free", "yojana", "laptop", "lottery", "winner", "kyc", "urgent", "verify", "prize", "claim", "bonus", "gift", "recharge", "cashback"];
    const foundWords = scamWords.filter(function(word) { return lowerUrl.includes(word); });
    if (foundWords.length > 0) {
        risk += 25;
        reasons.push("Danger: Lalach ya darane wale shabd mile hain: " + foundWords.join(", "));
    }

    const brands = ["sbi", "hdfc", "icici", "paytm", "phonepe", "gpay", "amazon", "flipkart", "uidai", "gov"];
    const officialDomains = ["sbi.co.in", "hdfcbank.com", "icicibank.com", "paytm.com", "phonepe.com", "amazon.in", "amazon.com", "flipkart.com", "uidai.gov.in"];
    const mentionsBrand = brands.some(function(brand) { return lowerUrl.includes(brand); });
    const isOfficial = officialDomains.some(function(domain) { return lowerUrl.includes(domain); });

    if (mentionsBrand && !isOfficial) {
        risk += 35;
        reasons.push("Danger: Nakli Brand Spoofing - Badi company ya bank ka naam use karke nakli link banaya gaya hai.");
    }

    if (/(\d{1,3}\.){3}\d{1,3}/.test(lowerUrl) || lowerUrl.includes("@")) {
        risk += 35;
        reasons.push("Danger: Link mein seedha IP address ya '@' symbol chhupa hai.");
    }

    const shorteners = ["bit.ly", "tinyurl.com", "t.co", "rb.gy", "cutt.ly", "is.gd"];
    if (shorteners.some(function(s) { return lowerUrl.includes(s); })) {
        risk += 20;
        reasons.push("Warning: Yeh ek shortened link hai jo asli website ka address chhupa raha hai.");
    }

    const hyphenCount = (lowerUrl.match(/-/g) || []).length;
    if (hyphenCount >= 3) {
        risk += 15;
        reasons.push("Warning: Domain mein bahut zyada hyphens (-) hain.");
    }

    if (risk === 0) {
        reasons.push("Safe: Koi bhi scam pattern ya khatarnak keyword nahi mila.");
    }

    if (risk > 100) {
        risk = 100;
    }

    let label = "LIKELY SAFE";
    resultBox.classList.remove("hidden");
    detectedUrlEl.textContent = "Checked URL: " + urlToCheck;
    riskScoreEl.textContent = "Risk Score: " + risk + "%";
    progressFill.style.width = risk + "%";

    if (risk >= 55) {
        label = "HIGH SCAM RISK!";
        statusText.textContent = label;
        statusText.style.color = "#ef4444";
        riskScoreEl.style.background = "rgba(239, 68, 68, 0.2)";
       riskScoreEl.style.color = "#fca5a5";
        progressFill.style.background = "#ef4444";
    } else if (risk >= 25) {
        label = "SUSPICIOUS LINK";
        statusText.textContent = label;
        statusText.style.color = "#f59e0b";
        riskScoreEl.style.background = "rgba(245, 158, 11, 0.2)";
        riskScoreEl.style.color = "#fcd34d";
        progressFill.style.background = "#f59e0b";
    } else {
        statusText.textContent = label;
        statusText.style.color = "#22c55e";
        riskScoreEl.style.background = "rgba(34, 197, 94, 0.2)";
        riskScoreEl.style.color = "#86efac";
        progressFill.style.background = "#22c55e";
    }

    reasonsList.innerHTML = "";
    reasons.forEach(function(reason) {
        const li = document.createElement("li");
        li.textContent = reason;
        reasonsList.appendChild(li);
    });

    lastReportText = "Scam Check Result: " + label + " (Risk: " + risk + "%)\nURL: " + urlToCheck + "\n- " + reasons.join("\n- ");
    saveHistory(urlToCheck, label, risk);
}

function copyReport() {
    if (!lastReportText) {
        return;
    }
    navigator.clipboard.writeText(lastReportText).then(function() {
        const btn = document.getElementById("copyBtn");
        btn.textContent = "Report Copied!";
        setTimeout(function() {
            btn.textContent = "Copy Report for WhatsApp";
        }, 1800);
    });
}

function saveHistory(url, label, risk) {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    saved.unshift(label + " (" + risk + "%) - " + url);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(saved.slice(0, 5)));
    renderHistory();
}

function renderHistory() {
    const historyBox = document.getElementById("historyBox");
    const historyList = document.getElementById("historyList");
    if (!historyBox || !historyList) {
        return;
    }
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    if (saved.length === 0) {
        historyBox.classList.add("hidden");
        return;
    }
    historyBox.classList.remove("hidden");
    historyList.innerHTML = "";
    saved.forEach(function(entry) {
        const li = document.createElement("li");
        li.textContent = entry;
        historyList.appendChild(li);
    });
}

function clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
}

renderHistory(); 