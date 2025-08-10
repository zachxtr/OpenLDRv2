const express = require('express')
const {initDatabase} = require('./utils/databaseUtil')
const {createNotification} = require('./services/notificationService')
const { createServer } = require('http')
const { Server } = require('socket.io')
const { Kafka } = require('kafkajs')

const app = express()

// app.use(express.json())

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: "*"
  }
})


app.get('/health', (req, res) => {
  res.status(200)
})

io.on('connection', (socket) => {
  console.log('Client connected')

  socket.on('message', (message) => {
      console.log(`Received from client: ${message}`)
  })

  socket.emit('message', 'Hello Client')
})

const kafka = new Kafka({ clientId: 'openldr-notifications', brokers: ['kafka1:19092'] })
const consumer = kafka.consumer({ groupId: 'openldr-notifications-consumer' })

const runKafkaConsumer = async () => {
  await consumer.connect()
  await consumer.subscribe({ topic: 'error', fromBeginning: true })

  await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
          const value = message.value.toString()
          console.log(`Kafka message: ${value}`)
          try {
            await createNotification(JSON.parse(value))
          } catch (error) {
            console.error('Internal DB Error: Failed to save notification', error)
          }
          io.sockets.emit('kafka-message', value)
      },
  })
}

// Start the server
const port = process.env.NOTIFICATIONS_PORT || 3005;
httpServer.listen(port, () => {
    console.log(`OpenLDR Notifications service running on port ${port}`);
});

runKafkaConsumer().catch(console.error)