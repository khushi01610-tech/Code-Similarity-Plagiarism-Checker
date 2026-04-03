document.addEventListener('DOMContentLoaded', () => {
    
    // Theme Toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            if (currentTheme === 'light') {
                document.documentElement.removeAttribute('data-theme');
                themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
            } else {
                document.documentElement.setAttribute('data-theme', 'light');
                themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
            }
        });
    }

    // Only run the rest if we are on the checker page
    const checkBtn = document.getElementById('checkBtn');
    if (!checkBtn) return;

    const code1 = document.getElementById('code1');
    const code2 = document.getElementById('code2');
    const resultA = document.getElementById('resultA');
    const resultB = document.getElementById('resultB');
    const loader = document.getElementById('loader');
    const dashboard = document.getElementById('dashboard');
    const resetBtn = document.getElementById('resetBtn');

    // File Upload Handling
    const handleFileUpload = (inputId, textareaId) => {
        const fileInput = document.getElementById(inputId);
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => document.getElementById(textareaId).value = e.target.result;
                reader.readAsText(file);
            }
        });
    };
    handleFileUpload('file1', 'code1');
    handleFileUpload('file2', 'code2');

    // Drag and Drop Handling
    const setupDropZone = (dropZoneId, textareaId) => {
        const dropZone = document.getElementById(dropZoneId);
        const textarea = document.getElementById(textareaId);

        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, preventDefaults, false);
        });

        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }

        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.style.border = '2px dashed var(--primary)', false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.style.border = 'none', false);
        });

        dropZone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files && files.length > 0) {
                const reader = new FileReader();
                reader.onload = (ev) => textarea.value = ev.target.result;
                reader.readAsText(files[0]);
            }
        });
    };
    setupDropZone('dropZone1', 'code1');
    setupDropZone('dropZone2', 'code2');

    // Check Similarity
    checkBtn.addEventListener('click', async () => {
        const val1 = code1.value;
        const val2 = code2.value;

        if (!val1.trim() || !val2.trim()) {
            alert('Please provide code in both editors to compare.');
            return;
        }

        // Show loader
        loader.style.display = 'flex';
        dashboard.style.display = 'none';

        try {
            // Change port if backend runs on a different port
            const response = await fetch('http://localhost:3000/compare', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code1: val1, code2: val2 })
            });

            if (!response.ok) {
                throw new Error('Failed to fetch from server');
            }

            const data = await response.json();
            
            // Artificial delay for UI UX
            setTimeout(() => {
                displayResults(data, val1, val2);
            }, 1500);

        } catch (error) {
            console.error('Error:', error);
            loader.style.display = 'none';
            alert('Error communicating with the backend server. Is it running?');
        }
    });

    // Display Results
    function displayResults(data, val1, val2) {
        loader.style.display = 'none';
        dashboard.style.display = 'block';

        // Hide textareas, show result divs
        code1.style.display = 'none';
        code2.style.display = 'none';
        resultA.style.display = 'block';
        resultB.style.display = 'block';

        checkBtn.style.display = 'none';

        // Render Highlighted Code
        renderHighlightedCode(val1, data.matchesCode1, resultA);
        renderHighlightedCode(val2, data.matchesCode2, resultB);

        // Update Dashboard
        const scoreCircle = document.getElementById('scoreCircle');
        const scoreText = document.getElementById('scoreText');
        const levelBadge = document.getElementById('levelBadge');
        
        // Dash array logic for circle animation
        let percent = data.similarity;
        scoreText.textContent = `${percent}%`;
        scoreCircle.setAttribute('stroke-dasharray', `${percent}, 100`);

        // Set colors based on level
        levelBadge.textContent = data.level;
        levelBadge.className = 'stat-value badge-level'; // reset

        let strokeColor = '';
        if (data.level === 'Low') {
            levelBadge.classList.add('level-low');
            strokeColor = 'var(--success)';
        } else if (data.level === 'Medium') {
            levelBadge.classList.add('level-med');
            strokeColor = 'var(--warning)';
        } else {
            levelBadge.classList.add('level-high');
            strokeColor = 'var(--danger)';
        }
        scoreCircle.style.stroke = strokeColor;
    }

    // Render lines mapping
    function renderHighlightedCode(code, matchesArray, container) {
        const lines = code.split(/\r?\n/);
        let html = '';

        lines.forEach((line, i) => {
            // Escape HTML
            let safeLine = line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            // Preserve empty lines
            if (safeLine.trim() === '') safeLine = '&nbsp;';

            let matchIndex = matchesArray[i];
            let lineClass = 'line-match-none';
            
            if (matchIndex !== null) {
                // To do: If we wanted to distinguish between exact match and partial match
                // we would need a score array. For now, let's treat matched as exact/high match.
                lineClass = 'line-match-high';
            }

            html += `<span class="line ${lineClass}">${safeLine}</span>`;
        });

        container.innerHTML = html;
    }

    // Reset UI
    resetBtn.addEventListener('click', () => {
        dashboard.style.display = 'none';
        code1.style.display = 'block';
        code2.style.display = 'block';
        resultA.style.display = 'none';
        resultB.style.display = 'none';
        checkBtn.style.display = 'inline-flex';
        // Reset code circle
        document.getElementById('scoreCircle').setAttribute('stroke-dasharray', `0, 100`);
    });

});
