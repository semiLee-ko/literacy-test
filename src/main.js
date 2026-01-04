import lowData from './data/level_low.json';
import midData from './data/level_middle.json';
import highData from './data/level_high.json';

// --- State ---
const state = {
    questions: [],
    currentIndex: 0,
    answers: [], // { question, selectedOptionIndex, isCorrect, timeTaken }
    startTime: 0,
    timerInterval: null,
    fontSize: 16,
    categoryScores: {},
};

// --- Constants ---
// Chart Colors
const CHART_COLORS = {
    'economic': '#ff6b6b', // Red
    'legal': '#4ecdc4', // Example Teal
    'life': '#ffe66d', // Example Yellow
    'digital': '#1a535c', // Example Dark Blue
    'unknown': '#c7c7c7'
};

const CATEGORY_MAP = {
    'finance': 'economic', 'shopping': 'economic',
    'legal': 'legal', 'contract': 'legal', 'insurance': 'legal',
    'life': 'life', 'work': 'life', 'transport': 'life',
    'tech': 'digital', 'security': 'digital'
};

const CATEGORY_LABELS = {
    'economic': '경제력',
    'legal': '법률력',
    'life': '생활력',
    'digital': '디지털력'
};

const GRADES = [
    { max: 30, title: "행복한 금붕어", desc: "기억력이 3초라도 행복하면 됐죠!", icon: 'fish' },
    { max: 70, title: "평범한 시민", desc: "살아가는 데 큰 지장은 없어요.", icon: 'person' },
    { max: 90, title: "꼼꼼한 지성인", desc: "작은 글씨도 놓치지 않는 매의 눈!", icon: 'graduate' },
    { max: 100, title: "생존 만렙 변호사", desc: "당신을 속일 수 있는 사람은 없습니다.", icon: 'scales' },
];

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initEvents();
});

function initEvents() {
    document.getElementById('btn-start').addEventListener('click', startQuiz);
    document.getElementById('btn-retry').addEventListener('click', resetQuiz);
    document.getElementById('btn-share').addEventListener('click', shareResult);
    document.getElementById('btn-review').addEventListener('click', showReview);
    document.getElementById('btn-close-review').addEventListener('click', closeReview);

    // Navigation buttons
    document.getElementById('btn-prev').addEventListener('click', goToPrevQuestion);
    document.getElementById('btn-next').addEventListener('click', goToNextQuestion);

    // Close modal when clicking overlay
    document.getElementById('review-modal').addEventListener('click', (e) => {
        if (e.target.id === 'review-modal') {
            closeReview();
        }
    });
}

// --- Navigation ---
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    window.scrollTo(0, 0);
}

// --- Quiz Logic ---
function startQuiz() {
    // 1. Select Questions (3 Low, 4 Mid, 3 High) and tag with difficulty
    const qLow = shuffle(lowData).slice(0, 3).map(q => ({ ...q, difficulty: 'low' }));
    const qMid = shuffle(midData).slice(0, 4).map(q => ({ ...q, difficulty: 'mid' }));
    const qHigh = shuffle(highData).slice(0, 3).map(q => ({ ...q, difficulty: 'high' }));

    state.questions = [...qLow, ...qMid, ...qHigh];
    state.currentIndex = 0;
    state.answers = [];
    state.startTime = Date.now();

    // Start Timer
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(updateTimer, 1000);

    showScreen('quiz-screen');
    renderQuestion();
}

function resetQuiz() {
    showScreen('intro-screen');
}

function renderQuestion() {
    const q = state.questions[state.currentIndex];

    // Progress
    document.getElementById('quiz-progress').textContent = `${state.currentIndex + 1} / ${state.questions.length}`;

    // Progress Bar
    const progressPercent = ((state.currentIndex + 1) / state.questions.length) * 100;
    document.getElementById('progress-bar-fill').style.width = `${progressPercent}%`;

    // Category Badge
    document.getElementById('category-badge').textContent = getCategoryName(q.category);

    // Difficulty Badge
    const difficultyBadge = document.getElementById('difficulty-badge');
    const difficultyMap = {
        'low': '하',
        'mid': '중',
        'high': '상'
    };
    difficultyBadge.textContent = difficultyMap[q.difficulty] || '중';
    difficultyBadge.className = `difficulty-tag difficulty-${q.difficulty}`;

    // Content
    document.getElementById('passage-text').textContent = q.context;
    document.getElementById('question-text').textContent = q.question;

    // Options
    const optionsContainer = document.getElementById('options-container');
    optionsContainer.innerHTML = '';

    q.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = optText;

        // Check if this option was previously selected
        const savedAnswer = state.answers[state.currentIndex];
        if (savedAnswer && savedAnswer.selectedOption === idx + 1) {
            btn.classList.add('selected');
        }

        btn.onclick = () => selectOption(idx, btn);
        optionsContainer.appendChild(btn);
    });

    // Update navigation buttons
    updateNavigationButtons();
}

function selectOption(idx, btnElement) {
    // Visual selection
    document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
    btnElement.classList.add('selected');

    // Save answer immediately
    saveAnswer(idx);

    // Auto-advance after short delay
    setTimeout(() => {
        goToNextQuestion();
    }, 300);
}

function saveAnswer(selectedIdx) {
    const q = state.questions[state.currentIndex];
    const isCorrect = (selectedIdx + 1) === q.answer;

    // Update or add answer for current question
    state.answers[state.currentIndex] = {
        question: q,
        selectedOption: selectedIdx + 1,
        isCorrect: isCorrect
    };

    // Update navigation buttons state
    updateNavigationButtons();
}

function goToPrevQuestion() {
    if (state.currentIndex > 0) {
        state.currentIndex--;
        renderQuestion();
    }
}

function goToNextQuestion() {
    if (state.currentIndex < state.questions.length - 1) {
        state.currentIndex++;
        renderQuestion();
    } else {
        // Last question - check if all answered before finishing
        checkQuizCompletion();
    }
}

function updateNavigationButtons() {
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');

    // Disable/enable previous button
    btnPrev.disabled = (state.currentIndex === 0);

    // Disable next button if no answer selected for current question
    const hasAnswer = state.answers[state.currentIndex] !== undefined;
    const isLastQuestion = state.currentIndex === state.questions.length - 1;

    btnNext.disabled = !hasAnswer || isLastQuestion;
}

function checkQuizCompletion() {
    // Check if all questions have been answered
    const unansweredCount = state.questions.length - state.answers.filter(a => a).length;

    if (unansweredCount > 0) {
        if (confirm(`${unansweredCount}개의 문제가 미응답 상태입니다.\n그래도 제출하시겠습니까?`)) {
            finishQuiz();
        }
    } else {
        finishQuiz();
    }
}

function commitAnswer(selectedIdx) {
    const q = state.questions[state.currentIndex];
    // Answer check: JSON answer is 1-based index (1, 2, 3, 4) usually, but let's check data type.
    // In JSON: "answer": 3 -> means 3rd option (index 2).
    // Let's assume input answer is 1-based index integer.
    const isCorrect = (selectedIdx + 1) === q.answer;

    state.answers.push({
        question: q,
        selectedOption: selectedIdx + 1,
        isCorrect: isCorrect
    });

    if (state.currentIndex < state.questions.length - 1) {
        state.currentIndex++;
        renderQuestion();
    } else {
        finishQuiz();
    }
}

function finishQuiz() {
    clearInterval(state.timerInterval);
    showScreen('loading-screen');

    // Simulated calculation delay
    setTimeout(() => {
        calculateResult();
        showScreen('result-screen');
    }, 2500); // 2.5s delay for tension
}

// --- Result Logic ---
function calculateResult() {
    const totalQ = state.questions.length;
    const correctCount = state.answers.filter(a => a.isCorrect).length;
    const score = correctCount * 10; // Simple 10 points per question for now

    // Determine Grade
    let grade = GRADES[0];
    for (const g of GRADES) {
        if (score <= g.max) {
            grade = g;
            break;
        }
    }

    // Render Result
    document.getElementById('score-val').textContent = `${score}점`;

    // Render grade with icon
    const gradeEl = document.getElementById('grade-val');
    gradeEl.innerHTML = `
        ${getGradeIconSvg(grade.icon)}
        <div>${grade.title}</div>
    `;

    // Timestamp
    const now = new Date();
    document.getElementById('result-timestamp').textContent = now.toLocaleString('ko-KR');

    // Final Time
    const elapsedSec = Math.floor((Date.now() - state.startTime) / 1000);
    const min = Math.floor(elapsedSec / 60).toString().padStart(2, '0');
    const sec = (elapsedSec % 60).toString().padStart(2, '0');
    document.getElementById('final-time').textContent = `${min}:${sec}`;

    // Render Statistics
    renderStatistics();
}

function renderStatistics() {
    // Calculate difficulty statistics
    const difficultyStats = {
        'high': { total: 0, correct: 0 },
        'mid': { total: 0, correct: 0 },
        'low': { total: 0, correct: 0 }
    };

    // Calculate category statistics
    const categoryStats = {};

    state.answers.forEach(ans => {
        // Difficulty stats
        const difficulty = ans.question.difficulty;
        if (difficultyStats[difficulty]) {
            difficultyStats[difficulty].total++;
            if (ans.isCorrect) difficultyStats[difficulty].correct++;
        }

        // Category stats
        const category = ans.question.category;
        if (!categoryStats[category]) {
            categoryStats[category] = { total: 0, correct: 0 };
        }
        categoryStats[category].total++;
        if (ans.isCorrect) categoryStats[category].correct++;
    });

    // Build HTML
    let statsHtml = '<div class="stats-container">';

    // Difficulty table
    statsHtml += '<div class="stats-section">';
    statsHtml += '<h3 class="stats-title">난이도별 통계</h3>';
    statsHtml += '<table class="stats-table">';
    statsHtml += '<thead><tr><th>난이도</th><th>문제 수</th><th>정답률</th></tr></thead>';
    statsHtml += '<tbody>';

    const difficultyLabels = { 'high': '상', 'mid': '중', 'low': '하' };
    const difficultyClasses = { 'high': 'difficulty-high', 'mid': 'difficulty-mid', 'low': 'difficulty-low' };

    for (const [key, stats] of Object.entries(difficultyStats)) {
        if (stats.total > 0) {
            const accuracy = Math.round((stats.correct / stats.total) * 100);
            statsHtml += `
                <tr>
                    <td><span class="difficulty-tag ${difficultyClasses[key]}">${difficultyLabels[key]}</span></td>
                    <td>${stats.correct} / ${stats.total}</td>
                    <td><strong>${accuracy}%</strong></td>
                </tr>
            `;
        }
    }

    statsHtml += '</tbody></table></div>';

    // Category table
    statsHtml += '<div class="stats-section">';
    statsHtml += '<h3 class="stats-title">카테고리별 통계</h3>';
    statsHtml += '<table class="stats-table">';
    statsHtml += '<thead><tr><th>카테고리</th><th>문제 수</th><th>정답률</th></tr></thead>';
    statsHtml += '<tbody>';

    for (const [category, stats] of Object.entries(categoryStats)) {
        const accuracy = Math.round((stats.correct / stats.total) * 100);
        statsHtml += `
            <tr>
                <td>${getCategoryName(category)}</td>
                <td>${stats.correct} / ${stats.total}</td>
                <td><strong>${accuracy}%</strong></td>
            </tr>
        `;
    }

    statsHtml += '</tbody></table></div>';
    statsHtml += '</div>';

    // Render to container
    const chartEl = document.querySelector('.chart-container');
    chartEl.innerHTML = statsHtml;
}


// --- Review Logic ---
function showReview() {
    const list = document.getElementById('review-list');
    list.innerHTML = '';

    state.answers.forEach((ans, idx) => {
        const item = document.createElement('div');
        item.className = 'review-item';

        const isCorrect = ans.isCorrect;
        const markSvg = isCorrect
            ? `<svg class="svg-icon review-icon correct" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" fill="#3182f6"/>
                <path d="M7 12L10.5 15.5L17 9" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>`
            : `<svg class="svg-icon review-icon wrong" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" fill="#e21a22"/>
                <path d="M8 8L16 16M16 8L8 16" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
              </svg>`;

        item.innerHTML = `
            <div class="review-header ${isCorrect ? 'correct' : 'wrong'}">
                <span>${idx + 1}. ${ans.question.title}</span>
                <span>${markSvg}</span>
            </div>
            <div class="review-body">
                <p><strong>지문:</strong><br>${ans.question.context}</p>
                <hr style="opacity: 0.2; margin: 10px 0;">
                <p><strong>문제:</strong> ${ans.question.question}</p>
                <p><strong>정답:</strong> ${ans.question.options[ans.question.answer - 1]}</p>
                <p><strong>내가 고른 답:</strong> ${ans.question.options[ans.selectedOption - 1]}</p>
                <div class="explanation-box">
                    <strong>해설:</strong><br>${ans.question.explanation}
                </div>
            </div>
        `;

        // Accordion toggle - works for all items now
        item.querySelector('.review-header').addEventListener('click', () => {
            const body = item.querySelector('.review-body');
            body.classList.toggle('open');
        });

        list.appendChild(item);
    });

    // Show modal
    const modal = document.getElementById('review-modal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeReview() {
    const modal = document.getElementById('review-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// --- Utilities ---
function updateTimer() {
    const now = Date.now();
    const diff = Math.floor((now - state.startTime) / 1000);
    const min = Math.floor(diff / 60).toString().padStart(2, '0');
    const sec = (diff % 60).toString().padStart(2, '0');

    const timerEl = document.getElementById('quiz-timer');
    const timeText = `${min}:${sec}`;

    // Find existing text node or create new one
    let textNode = null;
    for (let node of timerEl.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
            textNode = node;
            break;
        }
    }

    if (textNode) {
        textNode.textContent = timeText;
    } else {
        timerEl.appendChild(document.createTextNode(timeText));
    }
}

function changeFontSize(delta) {
    state.fontSize = Math.max(12, Math.min(24, state.fontSize + delta));
    document.getElementById('passage-text').style.fontSize = `${state.fontSize}px`;
}

function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function getGradeIconSvg(iconType) {
    const icons = {
        'fish': `<svg class="svg-icon grade-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 6C8 6 4 8 2 12C4 16 8 18 12 18C16 18 20 16 22 12C20 8 16 6 12 6Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
            <circle cx="12" cy="12" r="2" fill="currentColor"/>
            <path d="M2 12H4M20 12H22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        'person': `<svg class="svg-icon grade-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="7" r="4" stroke="currentColor" stroke-width="2"/>
            <path d="M5 20C5 16.134 8.134 13 12 13C15.866 13 19 16.134 19 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        'graduate': `<svg class="svg-icon grade-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L2 8L12 13L22 8L12 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
            <path d="M6 10.5V15.5C6 15.5 8 18 12 18C16 18 18 15.5 18 15.5V10.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M20 9V14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        'scales': `<svg class="svg-icon grade-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3V21M12 3L8 7H4L7 14H9M12 3L16 7H20L17 14H15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M8 21H16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>`
    };
    return icons[iconType] || icons['person'];
}

function getCategoryName(cat) {
    const map = {
        'finance': '금융',
        'legal': '법률',
        'tech': '디지털',
        'life': '생활',
        'contract': '계약',
        'shopping': '소비',
        'work': '근로',
        'insurance': '보험'
    };
    return map[cat] || cat;
}

function shareResult() {
    // Basic share example
    if (navigator.share) {
        navigator.share({
            title: '생존 문해력 성적표',
            text: `제 점수는 ${document.getElementById('score-val').textContent}입니다! 당신의 문해력은?`,
            url: window.location.href
        });
    } else {
        alert('공유하기 기능이 지원되지 않는 브라우저입니다.');
    }
}
