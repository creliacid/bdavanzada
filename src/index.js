const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const connectDB = require('../config/db');
const typeDefs = require('../schemas/typeDefs');
const resolvers = require('../resolvers/resolvers');

// Load environment variables
require('dotenv').config();

const app = express();
connectDB();
const PORT = process.env.PORT || 4000;

const server = new ApolloServer({ typeDefs, resolvers });
server.start().then(res => {
  server.applyMiddleware({ app });
  app.listen({ port: PORT }, () =>
    console.log(`Server running at http://localhost:${PORT}${server.graphqlPath}`)
  );
});
