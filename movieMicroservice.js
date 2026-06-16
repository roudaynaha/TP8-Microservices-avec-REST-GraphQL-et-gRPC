const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const mongoose = require('mongoose');

// 1. Connexion MongoDB avec gestion d'erreurs
mongoose.connect('mongodb://localhost:27017/streamingDB')
    .then(() => console.log("✅ Connecté à MongoDB (Service Films)"))
    .catch(err => console.error("❌ Erreur de connexion MongoDB :", err));

const MovieSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String
});

// Conversion automatique de l'ID MongoDB (_id) en id pour gRPC
MovieSchema.set('toJSON', { virtuals: true });
MovieSchema.set('toObject', { virtuals: true });

const MovieModel = mongoose.model('Movie', MovieSchema);

// 2. Chargement du fichier Proto
const movieProtoPath = 'movie.proto';
const packageDefinition = protoLoader.loadSync(movieProtoPath, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true
});
const movieProto = grpc.loadPackageDefinition(packageDefinition).movie;

// 3. Implémentation du service
const movieService = {
    searchMovies: async (call, callback) => {
        try {
            const movies = await MovieModel.find();
            callback(null, { movies });
        } catch (err) {
            callback({ code: grpc.status.INTERNAL, message: err.message });
        }
    },
    getMovie: async (call, callback) => {
        try {
            const movie = await MovieModel.findById(call.request.movie_id);
            if (!movie) return callback({ code: grpc.status.NOT_FOUND, message: "Film non trouvé" });
            callback(null, movie);
        } catch (err) {
            callback({ code: grpc.status.INVALID_ARGUMENT, message: "ID invalide" });
        }
    },
    createMovie: async (call, callback) => {
        try {
            const newMovie = new MovieModel(call.request);
            await newMovie.save();
            callback(null, newMovie);
        } catch (err) {
            callback({ code: grpc.status.INTERNAL, message: err.message });
        }
    },
    updateMovie: async (call, callback) => {
        try {
            const updated = await MovieModel.findByIdAndUpdate(
                call.request.id, 
                call.request, 
                { new: true }
            );
            callback(null, updated);
        } catch (err) {
            callback({ code: grpc.status.INTERNAL, message: err.message });
        }
    },
    deleteMovie: async (call, callback) => {
        try {
            await MovieModel.findByIdAndDelete(call.request.movie_id);
            callback(null, { message: "Supprimé avec succès" });
        } catch (err) {
            callback({ code: grpc.status.INTERNAL, message: err.message });
        }
    }
};

// 4. Lancement du serveur (Correction de bindAsync)
const server = new grpc.Server();
server.addService(movieProto.MovieService.service, movieService);

server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), (err, port) => {
    if (err) {
        console.error("❌ Échec du démarrage du serveur :", err);
        return;
    }
    console.log(`🚀 Microservice Films opérationnel sur le port ${port}`);
    // Rappel : server.start() n'est plus nécessaire ici
});