const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

// Chargement des protos
const movieProto = grpc.loadPackageDefinition(protoLoader.loadSync('movie.proto', {keepCase: true})).movie;
const tvShowProto = grpc.loadPackageDefinition(protoLoader.loadSync('tvShow.proto', {keepCase: true})).tvShow;

// On définit les clients UNE SEULE FOIS en haut du fichier
const clientMovie = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());
const clientTVShow = new tvShowProto.TVShowService('localhost:50052', grpc.credentials.createInsecure());

const resolvers = {
    Query: {
        movie: (_, { id }) => {
            return new Promise((res, rej) => {
                clientMovie.getMovie({ movie_id: id }, (err, response) => err ? rej(err) : res(response));
            });
        },
        movies: () => {
            return new Promise((res, rej) => {
                clientMovie.searchMovies({}, (err, response) => err ? rej(err) : res(response.movies));
            });
        },
        tvShow: (_, { id }) => {
            return new Promise((res, rej) => {
                clientTVShow.getTvshow({ tv_show_id: id }, (err, response) => err ? rej(err) : res(response));
            });
        },
        tvShows: () => {
            return new Promise((res, rej) => {
                clientTVShow.searchTvshows({}, (err, response) => err ? rej(err) : res(response.tv_shows));
            });
        }
    },
    Mutation: {
        // --- CRUD FILMS ---
        createMovie: (_, args) => {
            return new Promise((res, rej) => {
                clientMovie.createMovie(args, (err, response) => err ? rej(err) : res(response));
            });
        },
        updateMovie: (_, args) => {
            return new Promise((res, rej) => {
                clientMovie.updateMovie(args, (err, response) => err ? rej(err) : res(response));
            });
        },
        deleteMovie: (_, { id }) => {
            return new Promise((res, rej) => {
                clientMovie.deleteMovie({ movie_id: id }, (err, response) => err ? rej(err) : res(response.message));
            });
        },
        
        // --- CRUD SERIES ---
        createTvShow: (_, args) => {
            return new Promise((res, rej) => {
                clientTVShow.createTvshow(args, (err, response) => err ? rej(err) : res(response));
            });
        },
        deleteTvShow: (_, { id }) => {
            return new Promise((res, rej) => {
                clientTVShow.deleteTvshow({ tv_show_id: id }, (err, response) => err ? rej(err) : res(response.message));
            });
        }
    }
};

module.exports = resolvers;