import {
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ByteplusApi implements ICredentialType {
	name = 'byteplusApi';
	displayName = 'Byteplus API';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			default: '',
			typeOptions: { password: true },
		},
	];
}

