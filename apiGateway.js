const express = require('express');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express4');
const cors = require('cors');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const resolvers = require('./resolvers');
const fs = require('fs');

const typeDefs = fs.readFileSync('./schema.gql', 'utf8');
const app = express();

// 1. Chargement des définitions Proto
const movieProto = grpc.loadPackageDefinition(protoLoader.loadSync('movie.proto', {keepCase: true})).movie;
const tvShowProto = grpc.loadPackageDefinition(protoLoader.loadSync('tvShow.proto', {keepCase: true})).tvShow;

// 2. Initialisation des clients gRPC (Accessibles partout dans le fichier)
const clientMovie = new movieProto.MovieService('localhost:50051', grpc.credentials.createInsecure());
const clientTVShow = new tvShowProto.TVShowService('localhost:50052', grpc.credentials.createInsecure());

const server = new ApolloServer({ typeDefs, resolvers });

server.start().then(() => {
    // Middlewares
    app.use(cors());
    app.use(express.json());
    app.use('/graphql', expressMiddleware(server));

    // --- Endpoints REST : FILMS ---

    app.get('/movies', (req, res) => {
        clientMovie.searchMovies({}, (err, response) => {
            err ? res.status(500).json(err) : res.json(response.movies);
        });
    });

    app.get('/movies/:id', (req, res) => {
        clientMovie.getMovie({ movie_id: req.params.id }, (err, response) => {
            err ? res.status(500).json(err) : res.json(response);
        });
    });

    app.post('/movies', (req, res) => {
        clientMovie.createMovie(req.body, (err, response) => {
            err ? res.status(500).json(err) : res.json(response);
        });
    });

    app.put('/movies/:id', (req, res) => {
        clientMovie.updateMovie({ id: req.params.id, ...req.body }, (err, response) => {
            err ? res.status(500).json(err) : res.json(response);
        });
    });

    app.delete('/movies/:id', (req, res) => {
        clientMovie.deleteMovie({ movie_id: req.params.id }, (err, response) => {
            err ? res.status(500).json(err) : res.json(response);
        });
    });

    // --- Endpoints REST : SÉRIES TV ---

    app.get('/tvshows', (req, res) => {
        clientTVShow.searchTvshows({}, (err, response) => {
            err ? res.status(500).json(err) : res.json(response.tv_shows);
        });
    });

    app.get('/tvshows/:id', (req, res) => {
        clientTVShow.getTvshow({ tv_show_id: req.params.id }, (err, response) => {
            err ? res.status(500).json(err) : res.json(response);
        });
    });

    app.post('/tvshows', (req, res) => {
        clientTVShow.createTvshow(req.body, (err, response) => {
            err ? res.status(500).json(err) : res.json(response);
        });
    });

    app.delete('/tvshows/:id', (req, res) => {
        clientTVShow.deleteTvshow({ tv_show_id: req.params.id }, (err, response) => {
            err ? res.status(500).json(err) : res.json(response);
        });
    });

    app.listen(3000, () => {
        console.log('🚀 API Gateway prête sur http://localhost:3000');
    });
});