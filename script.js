// script.js
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const duckImg = new Image();
duckImg.src = 'duck.png'; // Bạn nhớ để file ảnh vào thư mục nhé

let ducks = [], winnersHistory = [], isRacing = false, winner = null;
let cameraX = 0;
const finishLine = 15000; // Đường đua dài cho kịch tính

// Khởi tạo kích thước
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.onresize = resize;
resize();

// Đọc file Excel từ bạn
document.getElementById('excel-file').onchange = (e) => {
    const reader = new FileReader();
    reader.onload = (event) => {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, {type: 'array'});
        const rawData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
        
        ducks = rawData.map((item, i) => ({
            stt: item.STT || i + 1,
            name: item.Tên || "Vịt ẩn danh",
            address: item["đia chỉ"] || "Không có địa chỉ",
            x: -Math.random() * 800, // So le lúc xuất phát
            y: 100 + (Math.random() * (canvas.height - 200)), // Phân bổ vịt khắp màn hình
            speed: 1 + Math.random() * 2,
            color: `hsl(${Math.random() * 360}, 70%, 60%)`,
            wiggle: Math.random() * 10
        }));
        document.getElementById('status').innerText = `Đã sẵn sàng ${ducks.length} chú vịt!`;
    };
    reader.readAsArrayBuffer(e.target.files[0]);
};

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Vẽ nền đường đua (vạch kẻ đường)
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.setLineDash([20, 20]);
    for(let i=0; i<canvas.height; i+=50) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Vẽ Vạch đích
    ctx.fillStyle = "#ff4757";
    ctx.fillRect(finishLine - cameraX, 0, 50, canvas.height);

    let leaderX = 0;
    let miniMapHTML = "";

    ducks.forEach(d => {
        if (isRacing && !winner) {
            // Tốc độ thay đổi ngẫu nhiên từng khung hình để tạo sự rượt đuổi
            d.speed += (Math.random() - 0.49) * 0.6;
            d.speed = Math.max(2, Math.min(d.speed, 15));
            d.x += d.speed;

            if (d.x > leaderX) leaderX = d.x;
            if (d.x >= finishLine) {
                winner = d;
                showWinnerPopup(d);
            }
        }

        // Vẽ vịt (Ảnh hoạt hình)
        const screenX = d.x - cameraX;
        if (screenX > -100 && screenX < canvas.width + 100) {
            const wiggleY = Math.sin(Date.now() * 0.01 + d.wiggle) * 5;
            
            if (duckImg.complete) {
                ctx.drawImage(duckImg, screenX, d.y + wiggleY, 50, 50);
            } else {
                // Nếu chưa có ảnh thì vẽ tạm hình tròn màu
                ctx.fillStyle = d.color;
                ctx.beginPath(); ctx.arc(screenX + 25, d.y + 25, 20, 0, Math.PI*2); ctx.fill();
            }

            // Tên người chơi
            ctx.fillStyle = "#333";
            ctx.font = "bold 12px Arial";
            ctx.textAlign = "center";
            ctx.fillText(d.name, screenX + 25, d.y - 5);
        }

        // Tạo Mini Map
        const progress = (d.x / finishLine) * 100;
        miniMapHTML += `<div class="map-duck" style="left:${progress}%; color:${d.color}">🦆</div>`;
    });

    document.getElementById('map-players').innerHTML = miniMapHTML;

    // Camera mượt mà - giữ vịt dẫn đầu ở khoảng 1/3 màn hình
    if (isRacing) {
        let targetCamX = leaderX - 300;
        cameraX += (targetCamX - cameraX) * 0.08;
    }

    requestAnimationFrame(draw);
}

function showWinnerPopup(d) {
    winnersHistory.push({ ...d, time: new Date().toLocaleTimeString() });
    document.getElementById('winner-name').innerText = d.name;
    document.getElementById('winner-info').innerText = "Địa chỉ: " + d.address;
    
    anime({
        targets: '#winner-popup',
        scale: [0, 1],
        opacity: [0, 1],
        duration: 800,
        easing: 'easeOutBack'
    });
}

// Hàm Chơi tiếp (Xóa người thắng)
window.continueRace = () => {
    ducks = ducks.filter(d => d.stt !== winner.stt); // Loại bỏ người vừa thắng
    ducks.forEach(d => { d.x = -Math.random() * 500; d.speed = 2; }); // Đưa mọi người về vạch xuất phát
    cameraX = 0;
    winner = null;
    anime({ targets: '#winner-popup', scale: 0, opacity: 0, duration: 300 });
    isRacing = true;
};

draw();