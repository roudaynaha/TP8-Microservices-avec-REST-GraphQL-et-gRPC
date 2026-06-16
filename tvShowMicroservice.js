const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const mongoose = require('mongoose'); // <--- C'est ce module qui manquait

// Connexion à MongoDB
mongoose.connect('mongodb://localhost:27017/streamingDB')
    .then(() => console.log("✅ Connecté à MongoDB (Service TV Shows)"))
    .catch(err => console.error("❌ Erreur de connexion MongoDB:", err));

// Modèle Mongoose
const TVShow = mongoose.model('TVShow', new mongoose.Schema({
    title: String,
    description: String
}));

const packageDefinition = protoLoader.loadSync('tvShow.proto', { keepCase: true });
const tvShowProto = grpc.loadPackageDefinition(packageDefinition).tvShow;

const tvShowService = {
    searchTvshows: async (call, callback) => {
        const tv_shows = await TVShow.find();
        callback(null, { tv_shows });
    },
    getTvshow: async (call, callback) => {
        try {
            const show = await TVShow.findById(call.request.tv_show_id);
            callback(null, show);
        } catch (err) { callback({ code: grpc.status.NOT_FOUND, message: "Non trouvé" }); }
    },
    createTvshow: async (call, callback) => {
        const newShow = new TVShow(call.request);
        await newShow.save();
        callback(null, newShow);
    },
    updateTvshow: async (call, callback) => {
        const updated = await TVShow.findByIdAndUpdate(call.request.id, call.request, { new: true });
        callback(null, updated);
    },
    deleteTvshow: async (call, callback) => {
        await TVShow.findByIdAndDelete(call.request.tv_show_id);
        callback(null, { message: "Série supprimée" });
    }
};

const server = new grpc.Server();
server.addService(tvShowProto.TVShowService.service, tvShowService);
server.bindAsync('0.0.0.0:50052', grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) return console.error(err);
    console.log(`🚀 Microservice TV Shows prêt sur le port ${port}`);
});