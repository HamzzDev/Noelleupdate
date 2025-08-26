const moment = require('moment-timezone');

function ucapan() {
    const time = moment.tz('Asia/Jakarta').format('HH');
    let res = "Selamat malam";
    if (time >= 4) res = "Selamat pagi";
    if (time > 10) res = "Selamat siang";
    if (time >= 15) res = "Selamat sore";
    if (time >= 18) res = "Selamat malam";
    return res;
}

function date() {
    // Menggunakan moment.js untuk konsistensi
    return moment.tz('Asia/Jakarta').format('dddd, DD MMMM YYYY');
}

function pickRandom(list) {
    return list[Math.floor(list.length * Math.random())];
}

module.exports = { ucapan, date, pickRandom };