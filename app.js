import { encodeText, packIntoBytes, unpackFromBytes, decodeText } from './huffman.js';
import { encodeLZW, decodeLZW } from './lzw.js'; 

// --- Dark Mode Logic ---
const themeToggleBtn = document.getElementById('themeToggle');
const themeToggleDarkIcon = document.getElementById('themeToggleDarkIcon');
const themeToggleLightIcon = document.getElementById('themeToggleLightIcon');

function updateThemeIcons() {
    if (document.documentElement.classList.contains('dark')) {
        themeToggleLightIcon.classList.remove('hidden');
        themeToggleDarkIcon.classList.add('hidden');
    } else {
        themeToggleLightIcon.classList.add('hidden');
        themeToggleDarkIcon.classList.remove('hidden');
    }
}
updateThemeIcons();
themeToggleBtn.addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    updateThemeIcons();
});

// --- Application State ---
let activeAlgorithm = null; 
let currentFile = null;
let currentFileText = "";
let currentFileBytes = null;
let activeDictionary = null; 

// --- DOM Elements ---
const introScreen = document.getElementById('introScreen');
const appScreen = document.getElementById('appScreen');
const backBtn = document.getElementById('backBtn');
const activeModeBadge = document.getElementById('activeModeBadge');
const uploadHint = document.getElementById('uploadHint');

const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const actionPanel = document.getElementById('actionPanel');
const fileNameDisplay = document.getElementById('fileNameDisplay');
const fileSizeDisplay = document.getElementById('fileSizeDisplay');
const statusDisplay = document.getElementById('statusDisplay');
const statsBox = document.getElementById('statsBox');
const outputSizeDisplay = document.getElementById('outputSizeDisplay');
const ratioDisplay = document.getElementById('ratioDisplay');

// --- Screen Routing ---
document.getElementById('btnDeflate').addEventListener('click', () => setMode('DEFLATE'));
document.getElementById('btnLzw').addEventListener('click', () => setMode('LZW')); // <-- ADD THIS LINE
document.getElementById('btnHuffman').addEventListener('click', () => setMode('HUFFMAN'));

backBtn.addEventListener('click', () => {
    appScreen.classList.add('hidden');
    introScreen.classList.remove('hidden');
    resetApp();
});

function setMode(mode) {
    activeAlgorithm = mode;
    introScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    
    // Theme the badge and hints based on selection
    if (mode === 'DEFLATE') {
        activeModeBadge.textContent = "Engine: DEFLATE";
        activeModeBadge.className = "mt-2 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300";
        uploadHint.textContent = "Supports .txt and .deflate files";
    } else if (mode === 'LZW') {
        activeModeBadge.textContent = "Engine: LZW";
        activeModeBadge.className = "mt-2 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300";
        uploadHint.textContent = "Supports .txt and .lzw files";
    } else {
        activeModeBadge.textContent = "Engine: Huffman";
        activeModeBadge.className = "mt-2 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300";
        uploadHint.textContent = "Supports .txt and .huff files";
    }
}

// --- Drag & Drop Visuals ---
uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('border-blue-500'); });
uploadZone.addEventListener('dragleave', () => { uploadZone.classList.remove('border-blue-500'); });
uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('border-blue-500');
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) handleFile(e.target.files[0]);
});

// --- Handle File Data ---
function handleFile(file) {
    currentFile = file;
    fileNameDisplay.textContent = file.name;
    fileSizeDisplay.textContent = `Original Size: ${(file.size / 1024).toFixed(2)} KB`;
    statusDisplay.textContent = "Ready for processing";
    
    uploadZone.classList.add('hidden');
    actionPanel.classList.remove('hidden');
    statsBox.classList.add('hidden');

    const reader = new FileReader();
    reader.onload = (e) => {
        // Read as buffer if it's ANY compressed format
        if (file.name.endsWith('.huff') || file.name.endsWith('.deflate') || file.name.endsWith('.lzw')) {
            currentFileBytes = new Uint8Array(e.target.result); // Will handle Huffman/Deflate
            currentFileText = "";
            // Keep the raw ArrayBuffer specifically for LZW's 16-bit view
            currentFile.rawBuffer = e.target.result; 
        } else {
            currentFileText = e.target.result;
            currentFileBytes = null;
        }
    };
    
    if (file.name.endsWith('.huff') || file.name.endsWith('.deflate') || file.name.endsWith('.lzw')) {
        reader.readAsArrayBuffer(file);
    } else {
        reader.readAsText(file);
    }
}


// --- Dynamic Download Helper ---
function downloadFile(data, originalName, actionType) {
    const isText = actionType === 'decompress';
    const blobOptions = isText ? { type: "text/plain" } : { type: "application/octet-stream" };
    const blob = new Blob([data], blobOptions);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    
    if (actionType === 'decompress') {
        link.download = originalName
            .replace('.huff', '-restored.txt')
            .replace('.deflate', '-restored.txt')
            .replace('.lzw', '-restored.txt');
    } else {
        let ext = '.huff'; // Default
        if (activeAlgorithm === 'DEFLATE') ext = '.deflate';
        if (activeAlgorithm === 'LZW') ext = '.lzw';
        
        link.download = originalName.replace('.txt', ext);
    }
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function showStats(finalSizeBytes, isCompressing) {
    statsBox.classList.remove('hidden');
    outputSizeDisplay.textContent = `${(finalSizeBytes / 1024).toFixed(2)} KB`;
    
    if (isCompressing) {
        const ratio = (1 - (finalSizeBytes / currentFile.size)) * 100;
        ratioDisplay.textContent = `Space Saved: ${ratio.toFixed(2)}%`;
        ratioDisplay.className = "text-sm font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300";
    } else {
        ratioDisplay.textContent = "Original Size Restored";
        ratioDisplay.className = "text-sm font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300";
    }
}

// --- Core Actions (The Dual Engine) ---
document.getElementById('compressBtn').addEventListener('click', () => {
    if (!currentFileText) return statusDisplay.textContent = "Error: Need a .txt file!";
    statusDisplay.textContent = `Compressing via ${activeAlgorithm}...`;
    
    setTimeout(() => {
        if (activeAlgorithm === 'DEFLATE') {
            const textBytes = new TextEncoder().encode(currentFileText);
            const compressedBytes = window.pako.deflate(textBytes);
            showStats(compressedBytes.length, true);
            downloadFile(compressedBytes, currentFile.name, 'compress', '.deflate');
        } else if (activeAlgorithm === 'LZW') {
            const compressed16Bit = encodeLZW(currentFileText);
            const byteLength = compressed16Bit.byteLength;
            showStats(byteLength, true);
            downloadFile(compressed16Bit.buffer, currentFile.name, 'compress', '.lzw');
        } else {
            const result = encodeText(currentFileText);
            activeDictionary = result.codes; 
            const compressedBytes = packIntoBytes(result.encodedBinaryString);
            showStats(compressedBytes.length, true);
            downloadFile(compressedBytes, currentFile.name, 'compress', '.huff');
        }
        statusDisplay.textContent = "Compression Complete!";
    }, 50);
});

document.getElementById('decompressBtn').addEventListener('click', () => {
    if (!currentFileBytes) return statusDisplay.textContent = "Error: Need a compressed file!";
    statusDisplay.textContent = `Decompressing via ${activeAlgorithm}...`;
    
    setTimeout(() => {
        try {
            if (activeAlgorithm === 'DEFLATE') {
                if (!currentFile.name.endsWith('.deflate')) throw new Error("Wrong format");
                const decompressedBytes = window.pako.inflate(currentFileBytes);
                const originalText = new TextDecoder().decode(decompressedBytes);
                showStats(originalText.length, false);
                downloadFile(originalText, currentFile.name, 'decompress');
            } else if (activeAlgorithm === 'LZW') {
                if (!currentFile.name.endsWith('.lzw')) throw new Error("Wrong format");
                const uint16View = new Uint16Array(currentFile.rawBuffer);
                const originalText = decodeLZW(uint16View);
                showStats(originalText.length, false);
                downloadFile(originalText, currentFile.name, 'decompress');
            } else {
                if (!currentFile.name.endsWith('.huff')) throw new Error("Wrong format");
                if (!activeDictionary) throw new Error("No dictionary in memory");
                const binaryString = unpackFromBytes(currentFileBytes);
                const originalText = decodeText(binaryString, activeDictionary);
                showStats(originalText.length, false);
                downloadFile(originalText, currentFile.name, 'decompress');
            }
            statusDisplay.textContent = "Decompression Complete!";
        } catch (e) {
            statusDisplay.textContent = `Error: ${e.message}. Did you pick the wrong mode?`;
        }
    }, 50);
});

// --- Reset ---
function resetApp() {
    currentFile = null;
    fileInput.value = "";
    uploadZone.classList.remove('hidden');
    actionPanel.classList.add('hidden');
    statusDisplay.textContent = "Waiting for action...";
}
document.getElementById('resetBtn').addEventListener('click', resetApp);