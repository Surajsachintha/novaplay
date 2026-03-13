const functions = require('firebase-functions');
const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

admin.initializeApp();

exports.serverSideMeta = functions.https.onRequest(async (req, res) => {
    const pathParts = req.path.split('/');
    const videoId = pathParts[pathParts.length - 1];

    let title = "NovaPlay - Premium Stream";
    let description = "Watch high-quality videos.";
    let image = "https://easyfix.ceyloniq.lk/favicon.png"; // ඔයාගේ logo එකේ link එක

    try {
        if (videoId) {
            // Firestore එකෙන් data ගමු
            const doc = await admin.firestore().collection('movies').doc(videoId).get();
            if (doc.exists) {
                const data = doc.data();
                title = data.title;
                description = data.description || "Watch this video on NovaPlay";
                image = data.thumbnailUrl;
            }
        }
    } catch (e) { console.log(e); }

    // React build එකේ index.html එක කියවනවා
    const indexPath = path.resolve(__dirname, '../dist/index.html');
    let html = fs.readFileSync(indexPath, 'utf8');

    // index.html එකේ තියෙන තැන් වලට අලුත් දත්ත දානවා
    html = html.replace(/__TITLE__/g, title);
    html = html.replace(/__DESCRIPTION__/g, description);
    html = html.replace(/__IMAGE__/g, image);

    res.send(html);
});