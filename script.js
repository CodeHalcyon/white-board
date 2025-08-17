Here is the JavaScript code for a fully functional whiteboard website using the GSAP library for animations.

This code assumes you have a basic HTML structure with elements that have the IDs and classes referenced in the script (e.g., `#whiteboard`, `.tool`, `#color-picker`). A recommended HTML structure is provided in the comments at the top of the code.

### Instructions:
1.  Create an HTML file and add a `<canvas>` and some buttons/inputs for the tools. You can use the structure commented out in the code below as a guide.
2.  Create a CSS file to style your toolbar and canvas.
3.  Include the GSAP library in your HTML file before your script file. You can use the CDN:
    `<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.11.5/gsap.min.js"></script>`
4.  Save the following code as a `.js` file (e.g., `whiteboard.js`) and link it in your HTML file.


/*
    RECOMMENDED HTML STRUCTURE:

    <head>
        <!-- Add GSAP Library -->
        <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.11.5/gsap.min.js" defer></script>
        <!-- Add your script -->
        <script src="your-script-name.js" defer></script>
        <link rel="stylesheet" href="your-styles.css">
    </head>
    <body>
        <div class="toolbar">
            <div class="tool-group">
                <button class="tool active" data-tool="pen" title="Pen"><img src="icon-pen.svg" alt="Pen"></button>
                <button class="tool" data-tool="eraser" title="Eraser"><img src="icon-eraser.svg" alt="Eraser"></button>
            </div>
            <div class="tool-group">
                <button class="tool" data-tool="rect" title="Rectangle"><img src="icon-rect.svg" alt="Rectangle"></button>
                <button class="tool" data-tool="circle" title="Circle"><img src="icon-circle.svg" alt="Circle"></button>
                <button class="tool" data-tool="text" title="Text"><img src="icon-text.svg" alt="Text"></button>
            </div>
            <div class="tool-group">
                <label for="color-picker">Color</label>
                <input type="color" id="color-picker" value="#000000">
            </div>
            <div class="tool-group">
                <label for="line-width">Width</label>
                <input type="range" id="line-width" min="1" max="100" value="5">
                <span id="line-width-label">5</span>
            </div>
            <div class="tool-group">
                <button id="clear-canvas" title="Clear Canvas"><img src="icon-clear.svg" alt="Clear"></button>
            </div>
        </div>
        <canvas id="whiteboard"></canvas>
    </body>
*/

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('whiteboard');
    const ctx = canvas.getContext('2d');

    // --- DOM Elements ---
    const toolbar = document.querySelector('.toolbar');
    const colorPicker = document.getElementById('color-picker');
    const lineWidthSlider = document.getElementById('line-width');
    const lineWidthLabel = document.getElementById('line-width-label');
    const clearCanvasBtn = document.getElementById('clear-canvas');

    // --- State ---
    let isDrawing = false;
    let currentTool = 'pen';
    let strokeColor = '#000000';
    let lineWidth = 5;
    let startX, startY;
    let canvasSnapshot; // Used for drawing shapes

    // --- Canvas Setup ---
    function resizeCanvas() {
        // Save current content
        const data = canvas.toDataURL();
        // Resize
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        // Restore content
        const img = new Image();
        img.src = data;
        img.onload = () => {
            ctx.drawImage(img, 0, 0);
        };
        // Reset context properties that are lost on resize
        updateContextProperties();
    }

    function updateContextProperties() {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }

    // --- Initial Setup ---
    resizeCanvas();
    updateContextProperties();

    // --- GSAP Animations ---
    gsap.from(".toolbar", { y: -80, opacity: 0, duration: 1, ease: "power2.out", delay: 0.5 });
    gsap.from("#whiteboard", { opacity: 0, duration: 1, ease: "power1.inOut", delay: 1 });


    // --- Event Listeners ---
    window.addEventListener('resize', resizeCanvas);
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    toolbar.addEventListener('click', handleToolbarClick);
    colorPicker.addEventListener('change', (e) => {
        strokeColor = e.target.value;
        updateContextProperties();
    });
    lineWidthSlider.addEventListener('input', (e) => {
        lineWidth = e.target.value;
        lineWidthLabel.textContent = lineWidth;
        updateContextProperties();
    });
    clearCanvasBtn.addEventListener('click', () => {
        gsap.to(canvas, {
            opacity: 0,
            duration: 0.5,
            ease: "power2.in",
            onComplete: () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                gsap.to(canvas, { opacity: 1, duration: 0.5, ease: "power2.out" });
            }
        });
    });

    // --- Tool Handling ---
    function handleToolbarClick(e) {
        const clickedTool = e.target.closest('.tool');
        if (clickedTool) {
            const toolName = clickedTool.dataset.tool;
            if (toolName) {
                // Handle special case for text tool
                if (toolName === 'text') {
                    canvas.style.cursor = 'text';
                    currentTool = 'text'; // Keep track but don't draw with it
                } else {
                    canvas.style.cursor = 'crosshair';
                    currentTool = toolName;
                }

                // Animate and update active class
                const allTools = document.querySelectorAll('.tool');
                allTools.forEach(tool => {
                    gsap.to(tool, { scale: 1, duration: 0.2 });
                    tool.classList.remove('active');
                });
                gsap.to(clickedTool, { scale: 1.2, duration: 0.2 });
                clickedTool.classList.add('active');
            }
        }
    }


    // --- Drawing Logic ---
    function getMousePos(e) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    function startDrawing(e) {
        const pos = getMousePos(e);
        isDrawing = true;
        startX = pos.x;
        startY = pos.y;
        
        if (currentTool === 'pen' || currentTool === 'eraser') {
            ctx.beginPath();
            ctx.moveTo(startX, startY);
        } else if (currentTool === 'rect' || currentTool === 'circle') {
            // Save the canvas state before drawing the shape preview
            canvasSnapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
        } else if (currentTool === 'text') {
            addText(pos.x, pos.y);
            isDrawing = false; // Prevent drawing while text input is active
        }
    }

    function draw(e) {
        if (!isDrawing) return;

        const pos = getMousePos(e);
        
        // Set composite operation for eraser/pen
        ctx.globalCompositeOperation = currentTool === 'eraser' ? 'destination-out' : 'source-over';
        
        switch (currentTool) {
            case 'pen':
            case 'eraser':
                ctx.lineTo(pos.x, pos.y);
                ctx.stroke();
                break;
            case 'rect':
                // Restore the original canvas to clear the previous preview
                ctx.putImageData(canvasSnapshot, 0, 0);
                drawRectangle(pos.x, pos.y);
                break;
            case 'circle':
                ctx.putImageData(canvasSnapshot, 0, 0);
                drawCircle(pos.x, pos.y);
                break;
        }
    }

    function stopDrawing(e) {
        if (!isDrawing) return;
        isDrawing = false;
        
        const pos = getMousePos(e);
        
        // Draw the final shape
        if (currentTool === 'rect') {
            ctx.putImageData(canvasSnapshot, 0, 0);
            drawRectangle(pos.x, pos.y);
        } else if (currentTool === 'circle') {
             ctx.putImageData(canvasSnapshot, 0, 0);
             drawCircle(pos.x, pos.y);
        }
        
        ctx.beginPath(); // Reset the path to avoid connecting future lines
    }

    // --- Shape and Text Functions ---
    function drawRectangle(endX, endY) {
        ctx.beginPath();
        ctx.rect(startX, startY, endX - startX, endY - startY);
        ctx.stroke();
    }

    function drawCircle(endX, endY) {
        ctx.beginPath();
        const radius = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
        ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
        ctx.stroke();
    }
    
    function addText(x, y) {
        const textInput = document.createElement('textarea');
        textInput.style.position = 'absolute';
        textInput.style.left = `${x + canvas.offsetLeft}px`;
        textInput.style.top = `${y + canvas.offsetTop}px`;
        textInput.style.font = `${lineWidth * 3}px sans-serif`;
        textInput.style.color = strokeColor;
        textInput.style.background = 'transparent';
        textInput.style.border = '1px dashed grey';
        textInput.style.outline = 'none';
        textInput.style.resize = 'none';
        textInput.style.overflow = 'hidden';
        textInput.style.whiteSpace = 'pre';
        document.body.appendChild(textInput);
        
        // Animate the input field
        gsap.from(textInput, { scale: 0.5, opacity: 0, duration: 0.3, ease: "back.out(1.7)" });

        textInput.focus();

        const finalizeText = () => {
            if (textInput.value) {
                ctx.globalCompositeOperation = 'source-over';
                ctx.fillStyle = strokeColor;
                ctx.font = `${lineWidth * 3}px sans-serif`;
                ctx.textBaseline = 'top';
                ctx.fillText(textInput.value, x, y);
            }
            document.body.removeChild(textInput);
        };

        textInput.addEventListener('blur', finalizeText);
        textInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                finalizeText();
            }
        });
    }
});