const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

// Charger le contrat des films
const packageDefinition = protoLoader.loadSync('movie.proto', {
    keepCase: true, longs: String, enums: String, defaults: true, oneofs: true
});
const movieProto = grpc.loadPackageDefinition(packageDefinition).movie;

// Initialiser le client sur le port 50051
const client = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());

// Tester la méthode GetMovie
client.getMovie({ movie_id: '1' }, (err, response) => {
    if (err) {
        console.error("Erreur gRPC:", err.message);
    } else {
        console.log("Réponse du Microservice Films:", response.movie);
    }
});