const kafka = require("kafka-node");
const { sequelize } = require('@openldr/database');
const messageHandler = require("./messageHandler");

const consumerOptions = {
  kafkaHost: 'kafka1:19092',
  groupId: 'openldr-external-storage-consumer',
  fromOffset: 'earliest'
}

// this is the kafka topic that the external storage service subscribed to as defined in minio
const consumerGroup = new kafka.ConsumerGroup(consumerOptions, 'mapped-inbound');

// Initialize database and start Kafka consumer
sequelize.authenticate()
  .then(() => {
    console.log('Database connection established successfully.');
    
    // Set up Kafka consumer
    consumerGroup.on("message", function (kafkaMessage) {
      messageHandler.handleMessage(kafkaMessage)
    });

    consumerGroup.on("error", function (err) {
      console.log("Error consuming kafka message:", err);
    });

    console.log('OpenLDR External Storage service running and consuming messages...');
  })
  .catch(err => {
    console.error('Service initialization failed:', err);
    process.exit(1);
  });