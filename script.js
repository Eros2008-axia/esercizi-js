// ============================================
// SCACCHI 3D - Gioco Completo
// ============================================
// ============================================
// SCACCHI 3D - Gioco Completo
// ============================================

// Variabili globali
let scene, camera, renderer;
let board = [];
let pieces = [];
let selectedPiece = null;
let validMoves = [];
let currentTurn = 'white';
let moveHistory = [];
let capturedPieces = { white: [], black: [] };
let animations = [];
let isAnimating = false;

// Configurazione
const BOARD_SIZE = 8;
const SQUARE_SIZE = 1;

// Scacchiera logica
let gameBoard = [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    [' ', ' ', ' ', ' ', ' ', ' ', ' ', ' '],
    [' ', ' ', ' ', ' ', ' ', ' ', ' ', ' '],
    [' ', ' ', ' ', ' ', ' ', ' ', ' ', ' '],
    [' ', ' ', ' ', ' ', ' ', ' ', ' ', ' '],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
];

const pieceSymbols = {
    'p': '♟', 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚',
    'P': '♙', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔'
};

// Inizializzazione
function init() {
    const container = document.getElementById('canvas-container');

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    scene.fog = new THREE.Fog(0x1a1a2e, 10, 50);

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 12, 12);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    scene.add(dirLight);

    createBoard();
    createPieces();

    // Eventi
    renderer.domElement.addEventListener('click', onMouseClick);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('wheel', onWheel);
    window.addEventListener('resize', onWindowResize);

    document.getElementById('resetBtn').addEventListener('click', resetGame);
    document.getElementById('rotateBtn').addEventListener('click', rotateCamera);
    document.getElementById('undoBtn').addEventListener('click', undoMove);

    animate();
}

function createBoard() {
    const boardGroup = new THREE.Group();
    for (let row = 0; row < BOARD_SIZE; row++) {
        board[row] = [];
        for (let col = 0; col < BOARD_SIZE; col++) {
            const isLight = (row + col) % 2 === 0;
            const square = new THREE.Mesh(
                new THREE.BoxGeometry(SQUARE_SIZE, 0.2, SQUARE_SIZE),
                new THREE.MeshStandardMaterial({ color: isLight ? 0xf0d9b5 : 0xb58863, metalness: 0.1, roughness: 0.7 })
            );
            square.position.set(col - 3.5, -0.1, row - 3.5);
            square.receiveShadow = true;
            square.userData = { row, col, type: 'square' };
            board[row][col] = square;
            boardGroup.add(square);
        }
    }
    const base = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 9), new THREE.MeshStandardMaterial({ color: 0x8b4513, metalness: 0.2, roughness: 0.8 }));
    base.position.set(0, -0.35, 0);
    base.receiveShadow = true;
    boardGroup.add(base);
    scene.add(boardGroup);
}

function createPieces() {
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const t = gameBoard[row][col];
            if (t !== ' ') createPiece(t, row, col);
        }
    }
}

function makeMaterial(color) {
    return new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.45 });
}

function buildDetailedPiece(type, color) {
    const g = new THREE.Group();
    const mat = makeMaterial(color);
    if (type === 'p') {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.24, 24), mat); base.position.y = 0.12; g.add(base);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.36, 24), mat); trunk.position.y = 0.12 + 0.36; g.add(trunk);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 12, 24), mat); ring.rotation.x = Math.PI/2; ring.position.y = 0.48; g.add(ring);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 16), mat); head.position.y = 0.12 + 0.36 + 0.23; g.add(head);
    } else if (type === 'r') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.6, 24), mat); body.position.y = 0.3; g.add(body);
        const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 12, 24), mat); topRing.rotation.x = Math.PI/2; topRing.position.y = 0.6; g.add(topRing);
        for (let i=0;i<6;i++){ const a=i/6*2*Math.PI; const x=Math.cos(a)*0.2,z=Math.sin(a)*0.2; const merl=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.12,0.072),mat); merl.position.set(x,0.66,z); merl.lookAt(0,0.66,0); g.add(merl);}    
    } else if (type === 'n') {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.2, 24), mat); base.position.y=0.1; g.add(base);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.45, 24), mat); body.position.y=0.335; g.add(body);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 0.18), mat); head.position.set(0.05,0.55,0); head.rotation.z=-0.2; g.add(head);
        for(let i=0;i<5;i++){ const mane=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.1,0.18),mat); mane.position.set(-0.08-i*0.02,0.35+i*0.04,0); mane.rotation.z=0.2; g.add(mane);} 
    } else if (type === 'b') {
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 24), mat); body.position.y=0.3; g.add(body);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 16), mat); neck.position.y=0.64; g.add(neck);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 16), mat); head.position.y=0.86; g.add(head);
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.02), makeMaterial(0x222222)); slit.position.y=0.86; slit.rotation.y=Math.PI/4; g.add(slit);
    } else if (type === 'q') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.55, 24), mat); body.position.y=0.275; g.add(body);
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 12, 24), mat); collar.rotation.x=Math.PI/2; collar.position.y=0.55; g.add(collar);
        for(let i=0;i<8;i++){ const a=i/8*2*Math.PI; const x=Math.cos(a)*0.18,z=Math.sin(a)*0.18; const spike=new THREE.Mesh(new THREE.ConeGeometry(0.06,0.14,12),mat); spike.position.set(x,0.62,z); spike.lookAt(0,0.85,0); g.add(spike);} const top=new THREE.Mesh(new THREE.SphereGeometry(0.06,16,12),mat); top.position.y=0.8; g.add(top);
    } else if (type === 'k') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.6, 24), mat); body.position.y=0.3; g.add(body);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 12, 24), mat); ring.rotation.x=Math.PI/2; ring.position.y=0.6; g.add(ring);
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.04), mat); vBar.position.y=0.72; g.add(vBar);
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.04), mat); hBar.position.y=0.72; g.add(hBar);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), mat); top.position.y=0.82; g.add(top);
    }
    return g;
}

function createPiece(type, row, col) {
    const isWhite = type === type.toUpperCase();
    const color = isWhite ? 0xf5f5dc : 0x2c2c2c;
    const piece = buildDetailedPiece(type.toLowerCase(), color);
    piece.position.set(col - 3.5, 0, row - 3.5);
    piece.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;} });
    piece.userData = { type: type.toLowerCase(), color: isWhite ? 'white':'black', row, col, isPiece: true };
    pieces.push(piece);
    scene.add(piece);
}

// Interazione
function onMouseClick(event) {
    if (isAnimating) return;
    const mouse = new THREE.Vector2((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);
    if (!intersects.length) return;
    const obj = intersects[0].object;
    if (obj.userData.isPiece) handlePieceClick(obj);
    else if (obj.userData.type === 'square') handleSquareClick(obj.userData.row, obj.userData.col);
}

function handlePieceClick(piece) {
    if (isAnimating) return;
    if (piece.userData.color !== currentTurn) { showMessage('Non è il tuo turno', 'error'); return; }
    clearSelection();
    selectedPiece = piece;
    highlightPiece(piece);
    validMoves = calculateValidMoves(piece);
    highlightValidMoves(validMoves);
}

function handleSquareClick(row, col) {
    if (!selectedPiece || isAnimating) return;
    const ok = validMoves.some(m => m.row === row && m.col === col);
    if (!ok) { showMessage('Mossa non valida!', 'error'); return; }
    movePiece(selectedPiece, row, col);
    clearSelection();
    switchTurn();
}

// Movimento e animazioni
function movePiece(piece, newRow, newCol) {
    const oldRow = piece.userData.row, oldCol = piece.userData.col;
    moveHistory.push({ piece, from: {row: oldRow, col: oldCol}, to: {row: newRow, col: newCol}, capturedPiece: null });

    const targetPiece = pieces.find(p => p.userData.row === newRow && p.userData.col === newCol && p !== piece);
    if (targetPiece) {
        scene.remove(targetPiece);
        pieces = pieces.filter(p => p !== targetPiece);
        capturedPieces[targetPiece.userData.color].push(targetPiece.userData.type);
        updateCapturedPieces();
        moveHistory[moveHistory.length - 1].capturedPiece = targetPiece;
    }

    const targetPos = { x: newCol - 3.5, y: 0, z: newRow - 3.5 };
    if (piece.userData.type === 'p') animateMove(piece, targetPos, 280);
    else piece.position.set(targetPos.x, targetPos.y, targetPos.z);

    gameBoard[oldRow][oldCol] = ' ';
    gameBoard[newRow][newCol] = piece.userData.color === 'white' ? piece.userData.type.toUpperCase() : piece.userData.type;
    piece.userData.row = newRow; piece.userData.col = newCol;
    hideMessage();
}

// Calcolo mosse
function calculateValidMoves(piece) {
    const moves = []; const { row, col, type } = piece.userData;
    if (type === 'p') calculatePawnMoves(piece, moves);
    else if (type === 'r') calculateRookMoves(row, col, moves);
    else if (type === 'n') calculateKnightMoves(row, col, moves);
    else if (type === 'b') calculateBishopMoves(row, col, moves);
    else if (type === 'q') { calculateRookMoves(row, col, moves); calculateBishopMoves(row, col, moves); }
    else if (type === 'k') calculateKingMoves(row, col, moves);
    return moves;
}

function calculatePawnMoves(piece, moves) {
    const { row, col, color } = piece.userData; const dir = color === 'white' ? -1 : 1; const startRow = color === 'white' ? 6 : 1;
    const r1 = row + dir; if (isValidPosition(r1, col) && gameBoard[r1][col] === ' ') { moves.push({row:r1,col}); if (row===startRow){ const r2=row+dir*2; if (gameBoard[r2][col]===' ') moves.push({row:r2,col}); } }
    for (const dc of [-1,1]) { const c=col+dc; if (isValidPosition(r1,c)) { const t=gameBoard[r1][c]; if (t!==' ' && isOpponentPiece(t,color)) moves.push({row:r1,col:c}); } }
}
function calculateRookMoves(row,col,moves){ calculateLinearMoves(row,col,[[0,1],[0,-1],[1,0],[-1,0]],moves);} 
function calculateBishopMoves(row,col,moves){ calculateLinearMoves(row,col,[[1,1],[1,-1],[-1,1],[-1,-1]],moves);} 
function calculateLinearMoves(row,col,dirs,moves){ for(const [dr,dc] of dirs){ let r=row+dr,c=col+dc; while(isValidPosition(r,c)){ const t=gameBoard[r][c]; if(t===''){/* none */} if(t===' '){ moves.push({row:r,col:c}); } else { if(isOpponentPiece(t, selectedPiece ? selectedPiece.userData.color : currentTurn)) moves.push({row:r,col:c}); break; } r+=dr; c+=dc; } } }
function calculateKnightMoves(row,col,moves){ for(const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]){ const r=row+dr,c=col+dc; if(isValidPosition(r,c)){ const t=gameBoard[r][c]; if(t===' '||isOpponentPiece(t, selectedPiece ? selectedPiece.userData.color : currentTurn)) moves.push({row:r,col:c}); } } }
function calculateKingMoves(row,col,moves){ for(const [dr,dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]){ const r=row+dr,c=col+dc; if(isValidPosition(r,c)){ const t=gameBoard[r][c]; if(t===' '||isOpponentPiece(t, selectedPiece ? selectedPiece.userData.color : currentTurn)) moves.push({row:r,col:c}); } } }

// Helper
function isValidPosition(row,col){ return row>=0&&row<BOARD_SIZE&&col>=0&&col<BOARD_SIZE; }
function isOpponentPiece(p,color){ return color==='white' ? p===p.toLowerCase() : p===p.toUpperCase(); }
function highlightPiece(piece){ piece.traverse(o=>{ if(o.material){ o.material.emissive=new THREE.Color(0x00ff00); o.material.emissiveIntensity=0.5; } }); }
function highlightValidMoves(moves){ moves.forEach(m=>{ const s=board[m.row][m.col]; s.material.emissive=new THREE.Color(0xffff00); s.material.emissiveIntensity=0.3; }); }
function clearSelection(){ if(selectedPiece){ selectedPiece.traverse(o=>{ if(o.material){ o.material.emissive=new THREE.Color(0x000000); } }); } board.forEach(r=>r.forEach(s=>{ s.material.emissive=new THREE.Color(0x000000);})); selectedPiece=null; validMoves=[]; }
function switchTurn(){ currentTurn = currentTurn==='white'?'black':'white'; updateTurnIndicator(); }
function updateTurnIndicator(){ const el=document.getElementById('turnIndicator'); if(el){ el.textContent=`Turno: ${currentTurn==='white'?'Bianco':'Nero'}`; el.className=`turn-indicator ${currentTurn}-turn`; } }
function updateCapturedPieces(){ const w=document.getElementById('whiteCaptured'); const b=document.getElementById('blackCaptured'); if(w) w.textContent=capturedPieces.white.map(p=>pieceSymbols[p]).join(' '); if(b) b.textContent=capturedPieces.black.map(p=>pieceSymbols[p.toUpperCase()]).join(' '); }
function showMessage(t,type='info'){ const m=document.getElementById('message'); if(!m) return; m.textContent=t; m.className=`message ${type}`; }
function hideMessage(){ const m=document.getElementById('message'); if(!m) return; m.className='message hidden'; }

// Controlli UI
function resetGame(){ pieces.forEach(p=>scene.remove(p)); pieces=[]; gameBoard=[
    ['r','n','b','q','k','b','n','r'],
    ['p','p','p','p','p','p','p','p'],
    [' ',' ',' ',' ',' ',' ',' ',' '],
    [' ',' ',' ',' ',' ',' ',' ',' '],
    [' ',' ',' ',' ',' ',' ',' ',' '],
    [' ',' ',' ',' ',' ',' ',' ',' '],
    ['P','P','P','P','P','P','P','P'],
    ['R','N','B','Q','K','B','N','R']
]; currentTurn='white'; moveHistory=[]; capturedPieces={white:[],black:[]}; clearSelection(); createPieces(); updateTurnIndicator(); updateCapturedPieces(); hideMessage(); showMessage('Nuova partita iniziata!','success'); setTimeout(hideMessage,1500); }
function rotateCamera(){ const targetZ = camera.position.z>0 ? -12 : 12; camera.position.set(0,12,targetZ); camera.lookAt(0,0,0); }
function undoMove(){ if(!moveHistory.length){ showMessage('Nessuna mossa da annullare!','error'); return;} const last=moveHistory.pop(); const {piece,from,to,capturedPiece}=last; piece.position.set(from.col-3.5,0,from.row-3.5); piece.userData.row=from.row; piece.userData.col=from.col; const ch=piece.userData.color==='white'?piece.userData.type.toUpperCase():piece.userData.type; gameBoard[from.row][from.col]=ch; gameBoard[to.row][to.col]=' '; if(capturedPiece){ capturedPiece.position.set(to.col-3.5,0,to.row-3.5); scene.add(capturedPiece); pieces.push(capturedPiece); capturedPieces[capturedPiece.userData.color].pop(); updateCapturedPieces(); const capChar=capturedPiece.userData.color==='white'?capturedPiece.userData.type.toUpperCase():capturedPiece.userData.type; gameBoard[to.row][to.col]=capChar; } switchTurn(); clearSelection(); showMessage('Mossa annullata!','success'); setTimeout(hideMessage,1200); }

// Animazione
function animate(){
    requestAnimationFrame(animate);
    if(selectedPiece){ selectedPiece.rotation.y += 0.01; }
    if(animations.length){
        const now=performance.now();
        animations = animations.filter(a=>{
            const t=Math.min(1,(now-a.start)/a.duration);
            const ease = t<0.5?2*t*t:-1+(4-2*t)*t;
            const nx=a.from.x+(a.to.x-a.from.x)*ease;
            const ny=a.from.y+(a.to.y-a.from.y)*ease + 0.02*Math.sin(Math.PI*t);
            const nz=a.from.z+(a.to.z-a.from.z)*ease;
            a.piece.position.set(nx,ny,nz);
            if(t>=1){ a.piece.position.set(a.to.x,a.to.y,a.to.z); return false; }
            return true;
        });
        isAnimating = animations.length>0;
        if(!isAnimating) hideMessage();
    }
    renderer.render(scene,camera);
}
function animateMove(piece,to,duration=300){
    const from={x:piece.position.x,y:piece.position.y,z:piece.position.z};
    animations.push({piece,from,to,start:performance.now(),duration});
    isAnimating=true;
}
function onWindowResize(){
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// ============================================
// CONTROLLI MOUSE PER ROTAZIONE CAMERA
// ============================================

let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

function onMouseDown(e) {
    if (e.button === 2) { // Tasto destro
        isDragging = true;
        previousMousePosition = { x: e.clientX, y: e.clientY };
    }
}

function onMouseMove(e) {
    if (isDragging) {
        const deltaX = e.clientX - previousMousePosition.x;
        const deltaY = e.clientY - previousMousePosition.y;
        
        const radius = Math.sqrt(
            camera.position.x * camera.position.x + 
            camera.position.z * camera.position.z
        );
        
        const angle = Math.atan2(camera.position.z, camera.position.x);
        const newAngle = angle - deltaX * 0.01;
        
        camera.position.x = radius * Math.cos(newAngle);
        camera.position.z = radius * Math.sin(newAngle);
        camera.position.y = Math.max(5, camera.position.y - deltaY * 0.05);
        
        camera.lookAt(0, 0, 0);
        
        previousMousePosition = { x: e.clientX, y: e.clientY };
    }
}

function onMouseUp() {
    isDragging = false;
}

function onContextMenu(e) {
    e.preventDefault();
}

function onWheel(e) {
    e.preventDefault();
    const delta = e.deltaY * 0.01;
    const radius = Math.sqrt(
        camera.position.x * camera.position.x + 
        camera.position.z * camera.position.z
    );
    const newRadius = Math.max(8, Math.min(20, radius + delta));
    const angle = Math.atan2(camera.position.z, camera.position.x);
    
    camera.position.x = newRadius * Math.cos(angle);
    camera.position.z = newRadius * Math.sin(angle);
    camera.lookAt(0, 0, 0);
}

// ============================================
// AVVIO
// ============================================

init();