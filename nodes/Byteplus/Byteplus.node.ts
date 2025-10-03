import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeOperationError,
} from 'n8n-workflow';

export class Byteplus implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Byteplus Chat',
		name: 'byteplusChat',
		icon: 'file:byteplus.svg',
		group: ['transform'],
		version: 1,
		description: 'Send prompts to Byteplus AI chat model',
		defaults: {
			name: 'Byteplus Chat',
		},
		inputs: ['main'],
		outputs: ['main'],

		credentials: [
			{
				name: 'byteplusApi',
				required: true,
			},
		],

		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Chat Completion',
						value: 'chatCompletion',
						description: 'Send a chat completion request to Byteplus AI',
						action: 'Send a chat completion request',
					},
				],
				default: 'chatCompletion',
			},
			{
				displayName: 'Model',
				name: 'model',
				type: 'string',
				default: 'skylark-pro-250415',
				description: 'Which model to use',
			},
			{
				displayName: 'System Prompt',
				name: 'systemPrompt',
				type: 'string',
				default: 'You are a helpful assistant.',
				description: 'Instruction for the AI assistant',
			},
			{
				displayName: 'User Prompt',
				name: 'userPrompt',
				type: 'string',
				default: '',
				description: 'The user input text',
				required: true,
			},
		],

		requestDefaults: {
			baseURL: 'https://ark.ap-southeast.bytepluses.com/api/v3/',
			headers: {
				'Content-Type': 'application/json',
			},
		},

	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				const model = this.getNodeParameter('model', i) as string;
				const systemPrompt = this.getNodeParameter('systemPrompt', i) as string;
				const userPrompt = this.getNodeParameter('userPrompt', i) as string;

				if (operation === 'chatCompletion') {
					const requestBody = {
						model,
						messages: [
							{
								role: 'system',
								content: systemPrompt,
							},
							{
								role: 'user',
								content: userPrompt,
							},
						],
					};

					const credentials = await this.getCredentials('byteplusApi');

					// Debug: Check if API key exists
					if (!credentials || !credentials.apiKey) {
						throw new NodeOperationError(this.getNode(), 'API Key is missing or invalid. Please check your Byteplus API credentials.');
					}

					// Debug: Log the first few characters of the API key (for debugging)
					const apiKey = credentials.apiKey as string;
					const apiKeyPreview = apiKey.substring(0, 8) + '...';
					console.log(`Using API Key: ${apiKeyPreview}`);

					let response;
					try {
						// Try manual authentication first
						response = await this.helpers.request.call(
							this,
							{
								method: 'POST',
								url: 'https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions',
								headers: {
									'Content-Type': 'application/json',
									'Authorization': `Bearer ${apiKey}`,
								},
								body: requestBody,
								json: true,
							},
						);
					} catch (error) {
						// If manual auth fails, try with requestWithAuthentication
						console.log('Manual auth failed, trying requestWithAuthentication...');
						response = await this.helpers.requestWithAuthentication.call(
							this,
							'byteplusApi',
							{
								method: 'POST',
								url: 'https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions',
								headers: {
									'Content-Type': 'application/json',
								},
								body: requestBody,
								json: true,
							},
						);
					}

					returnData.push({
						json: response,
						pairedItem: { item: i },
					});
				} else {
					throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not supported!`);
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: error.message },
						pairedItem: { item: i },
					});
				} else {
					throw error;
				}
			}
		}

		return [returnData];
	}
}
