export function encodeLZW(text) {
    if (!text) return new Uint16Array(0);

    const CLEAR_CODE = 256;
    const MAX_DICT_SIZE = 65535; 

    let dict = new Map();
    for (let i = 0; i < 256; i++) {
        dict.set(String.fromCharCode(i), i);
    }
    
    let dictSize = 257; 
    let currentString = "";
    let result = [CLEAR_CODE]; 

    for (let i = 0; i < text.length; i++) {
        let char = text.charAt(i);
        let combined = currentString + char;

        if (dict.has(combined)) {
            currentString = combined;
        } else {
            if (currentString !== "") result.push(dict.get(currentString));
            if (dictSize < MAX_DICT_SIZE) {
                dict.set(combined, dictSize++);
            } else {
                result.push(CLEAR_CODE);
                dict = new Map();
                for (let j = 0; j < 256; j++) dict.set(String.fromCharCode(j), j);
                dictSize = 257;
            }
            currentString = char;
        }
    }

    if (currentString !== "") {
        result.push(dict.get(currentString));
    }

    return new Uint16Array(result);
}

export function decodeLZW(compressedUint16Array) {
    if (compressedUint16Array.length === 0) return "";

    const CLEAR_CODE = 256;
    let dict, dictSize, currentString;
    let result = "";

    
    function resetDict() {
        dict = new Map();
        for (let i = 0; i < 256; i++) dict.set(i, String.fromCharCode(i));
        dictSize = 257;
    }

    resetDict();

    let i = 0;
    // Skip the initial clear code if it exists
    if (compressedUint16Array[i] === CLEAR_CODE) {
        i++;
    }

    currentString = dict.get(compressedUint16Array[i]);
    result += currentString;
    i++;

    
    for (; i < compressedUint16Array.length; i++) {
        let code = compressedUint16Array[i];

        
        if (code === CLEAR_CODE) {
            resetDict();
            i++; // Move to the next code
            if (i < compressedUint16Array.length) {
                currentString = dict.get(compressedUint16Array[i]);
                result += currentString;
            }
            continue; 
        }

        let entry = "";
        if (dict.has(code)) {
            entry = dict.get(code);
        } else if (code === dictSize) {
            entry = currentString + currentString.charAt(0);
        } else {
            throw new Error("Corrupted LZW file.");
        }

        result += entry;

        
        if (dictSize < 65535) {
            dict.set(dictSize++, currentString + entry.charAt(0));
        }
        
        currentString = entry;
    }

    return result;
}