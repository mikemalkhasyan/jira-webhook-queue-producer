const { SQSClient, SendMessageCommand } = require('@aws-sdk/client-sqs');
const { v4: uuidv4 } = require('uuid');

exports.handler = async (event) => {
  const client = new SQSClient({ region: process.env.AWS_REGION });

  const queueUrl = process.env.SQS_QUEUE_URL;
  const eventBody = event?.body;
  const deduplicationId = uuidv4();

  const input = {
    MessageBody: eventBody,
    QueueUrl: queueUrl,
    MessageGroupId: 'PRODUCER_LAMBDA_GROUP_ID',
    MessageDeduplicationId: deduplicationId,
    // Optional: Add MessageAttributes for structured metadata
    // MessageAttributes: {
    //     'AttributeName': {
    //         DataType: 'String',
    //         StringValue: 'AttributeValue'
    //     }
    // }
  };

  const parsedEventBody = JSON.parse(event?.body);

  const issueEventTypeName = parsedEventBody?.issue_event_type_name;
  const jiraIssueBody = parsedEventBody?.issue;

  try {
    const command = new SendMessageCommand(input);
    const data = await client.send(command);
    console.log('Message sent successfully:', data.MessageId);
    console.log('Jira Request Full Body: ', event);
    console.log('Jira Issue Key: ', jiraIssueBody?.key);
    console.log('Update Type: ', issueEventTypeName);
    return {
      statusCode: 200,
      message: `Message sent with ID: ${data.MessageId}`,
    };
  } catch (err) {
    console.error('Error sending message:', err);
    return {
      statusCode: 500,
      body: JSON.stringify(`Error: ${err.message}`),
    };
  }
};
