class Node {
    constructor(char, freq, left = null, right = null) {
      this.char = char;
      this.freq = freq;
      this.left = left;
      this.right = right;
    }
  }
  
  function buildFrequencyTable(text) {
    const freq = {};
    for (let char of text) freq[char] = (freq[char] || 0) + 1;
    return freq;
  }
  
  function buildHuffmanTree(freqTable) {
    const nodes = Object.keys(freqTable).map(char => new Node(char, freqTable[char]));
    while (nodes.length > 1) {
      nodes.sort((a, b) => b.freq - a.freq);
      const left = nodes.pop();
      const right = nodes.pop();
      nodes.push(new Node(null, left.freq + right.freq, left, right));
    }
    return nodes[0];
  }
  
  function generateCodes(node, currentCode, codes) {
    if (!node) return;
    if (node.char !== null) {
      codes[node.char] = currentCode;
      return;
    }
    generateCodes(node.left, currentCode + '0', codes);
    generateCodes(node.right, currentCode + '1', codes);
  }
  
  export function encodeText(text) {
    if (!text) return null;
    const freqTable = buildFrequencyTable(text);
    const rootNode = buildHuffmanTree(freqTable);
    const codes = {};
    generateCodes(rootNode, "", codes);
    
    let encodedBinaryString = "";
    for (let char of text) encodedBinaryString += codes[char];
    
    return { encodedBinaryString, codes };
  }
  
  export function packIntoBytes(binaryString) {
    const paddingLength = (8 - (binaryString.length % 8)) % 8;
    const paddedString = binaryString + '0'.repeat(paddingLength);
    const byteArray = new Uint8Array((paddedString.length / 8) + 1);
    byteArray[0] = paddingLength; 
  
    for (let i = 0; i < paddedString.length; i += 8) {
      byteArray[(i / 8) + 1] = parseInt(paddedString.slice(i, i + 8), 2); 
    }
    return byteArray;
  }
  
  export function unpackFromBytes(byteArray) {
    if (byteArray.length === 0) return "";
    const paddingLength = byteArray[0];
    let binaryString = "";
  
    for (let i = 1; i < byteArray.length; i++) {
      binaryString += byteArray[i].toString(2).padStart(8, '0');
    }
    return paddingLength > 0 ? binaryString.slice(0, -paddingLength) : binaryString;
  }
  
  export function decodeText(binaryString, codes) {
    const reverseCodes = {};
    for (let char in codes) reverseCodes[codes[char]] = char;
  
    let decodedText = "";
    let currentBits = "";
  
    for (let bit of binaryString) {
      currentBits += bit;
      if (reverseCodes[currentBits]) {
        decodedText += reverseCodes[currentBits];
        currentBits = "";
      }
    }
    return decodedText;
  }