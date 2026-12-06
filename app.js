"use strict";

const COURSE_IDS = ["start", "learning-types", "regression", "classification", "generalization", "checkpoint"];
const COMPLETED_KEY = "ml-lab-completed-v1";
const completedLessons = new Set(loadCompletedLessons());

function loadCompletedLessons() {
    try {
        const saved = JSON.parse(localStorage.getItem(COMPLETED_KEY) || "[]");
        return Array.isArray(saved) ? saved.filter((id) => COURSE_IDS.includes(id)) : [];
    } catch {
        return [];
    }
}

function saveProgress() {
    try {
        localStorage.setItem(COMPLETED_KEY, JSON.stringify([...completedLessons]));
    } catch {
        // The course remains usable when browser storage is disabled.
    }
    updateProgress();
}

function updateProgress() {
    const lessonCount = completedLessons.size;
    document.querySelector("#progress-label").textContent = `Your progress · ${lessonCount} of ${COURSE_IDS.length - 1} lessons`;
    document.querySelector("#progress-fill").style.width = `${(lessonCount / (COURSE_IDS.length - 1)) * 100}%`;
    document.querySelectorAll(".lesson-link").forEach((link) => {
        const id = link.dataset.lesson;
        link.classList.toggle("completed", completedLessons.has(id));
        if (completedLessons.has(id)) {
            link.setAttribute("aria-label", `${link.textContent.trim()}, completed`);
        } else {
            link.removeAttribute("aria-label");
        }
    });
}

const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.dataset.courseLesson;
        document.querySelectorAll(".lesson-link").forEach((link) => {
            const active = link.dataset.lesson === id;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });
        if (id !== "start" && id !== "checkpoint") {
            completedLessons.add(id);
            saveProgress();
        }
    }
}, { rootMargin: "-25% 0px -60% 0px" });

document.querySelectorAll("[data-course-lesson]").forEach((lesson) => observer.observe(lesson));

document.querySelector("#reset-progress").addEventListener("click", () => {
    completedLessons.clear();
    try {
        localStorage.removeItem(COMPLETED_KEY);
    } catch {
        // The visible course still resets when browser storage is disabled.
    }
    updateProgress();
});

updateProgress();

const regressionData = [
    { x: 0.7, y: 6.4 }, { x: 1.5, y: 7.1 }, { x: 2.4, y: 10.8 },
    { x: 3.2, y: 11.6 }, { x: 4.1, y: 15.4 }, { x: 5.0, y: 16.3 },
    { x: 5.8, y: 19.8 }, { x: 7.0, y: 21.7 }, { x: 8.3, y: 24.2 },
    { x: 9.4, y: 28.5 }
];

const regressionCanvas = document.querySelector("#regression-chart");
const slopeSlider = document.querySelector("#slope-slider");
const biasSlider = document.querySelector("#bias-slider");
const slopeOutput = document.querySelector("#slope-value");
const biasOutput = document.querySelector("#bias-value");
const lossOutput = document.querySelector("#loss-value");

function regressionLoss(slope, bias) {
    return regressionData.reduce((sum, point) => {
        const error = slope * point.x + bias - point.y;
        return sum + error * error;
    }, 0) / regressionData.length;
}

function drawRegression() {
    const rect = regressionCanvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const ratio = window.devicePixelRatio || 1;
    regressionCanvas.width = Math.round(rect.width * ratio);
    regressionCanvas.height = Math.round(rect.height * ratio);
    const context = regressionCanvas.getContext("2d");
    context.scale(ratio, ratio);

    const width = rect.width;
    const height = rect.height;
    const margin = { top: 14, right: 12, bottom: 28, left: 38 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const xMax = 10;
    const yMax = 32;
    const xToCanvas = (x) => margin.left + (x / xMax) * plotWidth;
    const yToCanvas = (y) => margin.top + (1 - y / yMax) * plotHeight;
    const isNarrow = width < 360;

    context.clearRect(0, 0, width, height);
    context.font = `${isNarrow ? 9 : 10}px "DM Mono", monospace`;
    context.fillStyle = "#778398";
    context.strokeStyle = "rgba(201, 213, 230, 0.10)";
    context.lineWidth = 1;

    for (let value = 0; value <= yMax; value += 10) {
        const y = yToCanvas(value);
        context.beginPath();
        context.moveTo(margin.left, y);
        context.lineTo(width - margin.right, y);
        context.stroke();
        context.fillText(String(value), 7, y + 3);
    }
    for (let value = 0; value <= xMax; value += 2) {
        const x = xToCanvas(value);
        context.beginPath();
        context.moveTo(x, margin.top);
        context.lineTo(x, height - margin.bottom);
        context.stroke();
        context.fillText(String(value), x - 3, height - 8);
    }

    const slope = Number(slopeSlider.value);
    const bias = Number(biasSlider.value);
    const predictedStart = Math.max(0, Math.min(yMax, bias));
    const predictedEnd = Math.max(0, Math.min(yMax, slope * xMax + bias));
    context.beginPath();
    context.moveTo(xToCanvas(0), yToCanvas(predictedStart));
    context.lineTo(xToCanvas(xMax), yToCanvas(predictedEnd));
    context.strokeStyle = "#b7a5ff";
    context.lineWidth = 2.5;
    context.stroke();

    regressionData.forEach(({ x, y }) => {
        context.beginPath();
        context.arc(xToCanvas(x), yToCanvas(y), 4, 0, Math.PI * 2);
        context.fillStyle = "#78e0c3";
        context.fill();
        context.strokeStyle = "#1a2730";
        context.lineWidth = 1.5;
        context.stroke();
    });

    slopeOutput.textContent = slope.toFixed(1);
    biasOutput.textContent = `${bias.toFixed(1)} cm`;
    lossOutput.textContent = regressionLoss(slope, bias).toFixed(1);
}

function takeLearningStep() {
    const slope = Number(slopeSlider.value);
    const bias = Number(biasSlider.value);
    let slopeGradient = 0;
    let biasGradient = 0;

    regressionData.forEach(({ x, y }) => {
        const error = slope * x + bias - y;
        slopeGradient += error * x;
        biasGradient += error;
    });

    slopeGradient = (2 * slopeGradient) / regressionData.length;
    biasGradient = (2 * biasGradient) / regressionData.length;
    slopeSlider.value = String(Math.max(0, Math.min(5, slope - 0.0015 * slopeGradient)));
    biasSlider.value = String(Math.max(-2, Math.min(12, bias - 0.01 * biasGradient)));
    drawRegression();
}

slopeSlider.addEventListener("input", drawRegression);
biasSlider.addEventListener("input", drawRegression);
document.querySelector("#train-step").addEventListener("click", takeLearningStep);
document.querySelector("#reset-regression").addEventListener("click", () => {
    slopeSlider.value = "1";
    biasSlider.value = "0";
    drawRegression();
});

const classPoints = [
    { x: 15, y: 19, group: "mint" }, { x: 25, y: 28, group: "mint" },
    { x: 32, y: 18, group: "mint" }, { x: 18, y: 39, group: "mint" },
    { x: 38, y: 32, group: "mint" }, { x: 28, y: 46, group: "mint" },
    { x: 13, y: 53, group: "mint" }, { x: 43, y: 43, group: "mint" },
    { x: 60, y: 54, group: "lilac" }, { x: 73, y: 68, group: "lilac" },
    { x: 84, y: 57, group: "lilac" }, { x: 67, y: 82, group: "lilac" },
    { x: 91, y: 76, group: "lilac" }, { x: 77, y: 92, group: "lilac" },
    { x: 56, y: 73, group: "lilac" }, { x: 88, y: 43, group: "lilac" }
];

const classCanvas = document.querySelector("#classification-chart");
const queryX = document.querySelector("#query-x");
const queryY = document.querySelector("#query-y");
const neighborSlider = document.querySelector("#neighbors-slider");

function classifyQuery() {
    const point = { x: Number(queryX.value), y: Number(queryY.value) };
    const neighborCount = Number(neighborSlider.value);
    return classPoints
        .map((example) => ({
            ...example,
            distance: Math.hypot(example.x - point.x, example.y - point.y)
        }))
        .sort((left, right) => left.distance - right.distance)
        .slice(0, neighborCount);
}

function drawClassification() {
    const rect = classCanvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const ratio = window.devicePixelRatio || 1;
    classCanvas.width = Math.round(rect.width * ratio);
    classCanvas.height = Math.round(rect.height * ratio);
    const context = classCanvas.getContext("2d");
    context.scale(ratio, ratio);

    const width = rect.width;
    const height = rect.height;
    const margin = 24;
    const plotWidth = width - margin * 2;
    const plotHeight = height - margin * 2;
    const mapX = (value) => margin + (value / 100) * plotWidth;
    const mapY = (value) => height - margin - (value / 100) * plotHeight;
    const nearest = classifyQuery();
    const nearestSet = new Set(nearest.map((item) => item));

    context.clearRect(0, 0, width, height);
    context.font = '9px "DM Mono", monospace';
    context.fillStyle = "#748095";
    context.strokeStyle = "rgba(201, 213, 230, 0.09)";
    for (let value = 0; value <= 100; value += 20) {
        const x = mapX(value);
        const y = mapY(value);
        context.beginPath();
        context.moveTo(x, margin);
        context.lineTo(x, height - margin);
        context.stroke();
        context.beginPath();
        context.moveTo(margin, y);
        context.lineTo(width - margin, y);
        context.stroke();
    }

    const query = { x: Number(queryX.value), y: Number(queryY.value) };
    nearest.forEach((neighbor) => {
        context.beginPath();
        context.moveTo(mapX(query.x), mapY(query.y));
        context.lineTo(mapX(neighbor.x), mapY(neighbor.y));
        context.strokeStyle = "rgba(247, 206, 117, 0.35)";
        context.lineWidth = 1;
        context.stroke();
    });

    classPoints.forEach((point) => {
        context.beginPath();
        context.arc(mapX(point.x), mapY(point.y), nearestSet.has(point) ? 5.5 : 4.5, 0, Math.PI * 2);
        context.fillStyle = point.group === "mint" ? "#78e0c3" : "#b7a5ff";
        context.fill();
        context.strokeStyle = nearestSet.has(point) ? "#f7ce75" : "#171d2a";
        context.lineWidth = nearestSet.has(point) ? 1.5 : 1;
        context.stroke();
    });

    context.beginPath();
    context.arc(mapX(query.x), mapY(query.y), 7, 0, Math.PI * 2);
    context.fillStyle = "#f7ce75";
    context.fill();
    context.strokeStyle = "#fff1c8";
    context.lineWidth = 2;
    context.stroke();

    document.querySelector("#query-x-value").textContent = query.x;
    document.querySelector("#query-y-value").textContent = query.y;
    document.querySelector("#neighbors-value").textContent = neighborSlider.value;

    const mintVotes = nearest.filter((item) => item.group === "mint").length;
    const lilacVotes = nearest.length - mintVotes;
    const prediction = document.querySelector("#class-prediction");
    const winner = mintVotes >= lilacVotes ? "MINT" : "LILAC";
    prediction.textContent = `The ${winner} group`;
    prediction.classList.toggle("lilac-result", winner === "LILAC");
    document.querySelector("#class-reason").textContent =
        `${mintVotes} mint · ${lilacVotes} lilac among the ${nearest.length} nearest dots.`;
}

[queryX, queryY, neighborSlider].forEach((slider) => slider.addEventListener("input", drawClassification));

const quizForm = document.querySelector("#quiz-form");
const quizResult = document.querySelector("#quiz-result");

quizForm.addEventListener("submit", (event) => {
    event.preventDefault();
    let score = 0;
    const questions = [...document.querySelectorAll(".quiz-question")];

    questions.forEach((question) => {
        const answer = question.dataset.answer;
        const selected = question.querySelector('input[type="radio"]:checked');
        const explanation = question.querySelector(".quiz-explanation");
        const correct = selected?.value === answer;
        if (correct) score += 1;

        question.querySelectorAll("label").forEach((label) => {
            label.classList.remove("correct-answer", "wrong-answer");
            const input = label.querySelector("input");
            if (input.value === answer) label.classList.add("correct-answer");
            else if (input.checked) label.classList.add("wrong-answer");
        });

        explanation.textContent = explanationFor(question.dataset.answer);
        explanation.hidden = false;
    });

    quizResult.textContent = `${score} of ${questions.length} correct. ${score === questions.length ? "Perfect score—look at you go!" : "Review the explanations, then give it another go."}`;
    if (score === questions.length) {
        document.querySelector("#finish-card").hidden = false;
        completedLessons.add("checkpoint");
        saveProgress();
    }
});

function explanationFor(answer) {
    const explanations = {
        b: "ML models learn patterns from example data. The examples guide the model's predictions.",
        a: "Spam/not spam is a choice between categories, so it is classification.",
        c: "A separate test set checks whether a model can handle new, unseen examples."
    };
    return explanations[answer];
}

window.addEventListener("resize", () => {
    drawRegression();
    drawClassification();
});

drawRegression();
drawClassification();
