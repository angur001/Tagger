// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

interface Tag {
	title: string;
	filePath: string;
	lineNumber: number;
	lineText: string;
	priority: 'green' | 'blue' | 'yellow' | 'red';
}

interface PriorityOption {
	label: string;
	value: 'green' | 'blue' | 'yellow' | 'red';
	emoji: string;
}

// Storage for tags across the workspace
let tags: Tag[] = [];

// Decoration types for different priorities
let decorationTypes: Map<string, vscode.TextEditorDecorationType>;

// Priority options with emojis
const priorityOptions: PriorityOption[] = [
	{ label: '🟢 Green - Low Priority', value: 'green', emoji: '🟢' },
	{ label: '🔵 Blue - Normal Priority', value: 'blue', emoji: '🔵' },
	{ label: '🟡 Yellow - High Priority', value: 'yellow', emoji: '🟡' },
	{ label: '🔴 Red - Critical Priority', value: 'red', emoji: '🔴' }
];

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "tagger" is now active!');

	// Initialize decoration types for different priorities
	decorationTypes = new Map([
		['green', vscode.window.createTextEditorDecorationType({
			backgroundColor: 'rgba(34, 197, 94, 0.2)',
			border: '1px solid rgba(34, 197, 94, 0.5)',
			isWholeLine: true
		})],
		['blue', vscode.window.createTextEditorDecorationType({
			backgroundColor: 'rgba(59, 130, 246, 0.2)',
			border: '1px solid rgba(59, 130, 246, 0.5)',
			isWholeLine: true
		})],
		['yellow', vscode.window.createTextEditorDecorationType({
			backgroundColor: 'rgba(234, 179, 8, 0.2)',
			border: '1px solid rgba(234, 179, 8, 0.5)',
			isWholeLine: true
		})],
		['red', vscode.window.createTextEditorDecorationType({
			backgroundColor: 'rgba(239, 68, 68, 0.2)',
			border: '1px solid rgba(239, 68, 68, 0.5)',
			isWholeLine: true
		})]
	]);

	// Load tags from global state
	tags = context.globalState.get<Tag[]>('tags', []);

	// Migrate existing tags without priority to default blue priority
	let needsMigration = false;
	tags = tags.map(tag => {
		if (!(tag as any).priority) {
			needsMigration = true;
			return { ...tag, priority: 'blue' as const };
		}
		return tag;
	});

	// Save migrated tags if needed
	if (needsMigration) {
		context.globalState.update('tags', tags);
	}

	// Apply decorations to all open editors
	vscode.window.visibleTextEditors.forEach(updateDecorations);

	// Update decorations when switching editors
	vscode.window.onDidChangeActiveTextEditor(editor => {
		if (editor) {
			updateDecorations(editor);
		}
	}, null, context.subscriptions);

	// Update decorations when document changes
	vscode.workspace.onDidChangeTextDocument(event => {
		const editor = vscode.window.activeTextEditor;
		if (editor && editor.document === event.document) {
			updateDecorations(editor);
		}
	}, null, context.subscriptions);

	// Command to set a tag on the current line
	const setTagCommand = vscode.commands.registerCommand('tagger.setTag', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showErrorMessage('No active editor found');
			return;
		}

		const position = editor.selection.active;
		const lineNumber = position.line;
		const lineText = editor.document.lineAt(lineNumber).text.trim();
		const filePath = editor.document.uri.fsPath;

		// Ask user for tag title
		const inputTitle = await vscode.window.showInputBox({
			prompt: 'Enter tag title (press Enter for default)',
			placeHolder: `Line ${lineNumber + 1}: ${lineText.substring(0, 50)}${lineText.length > 50 ? '...' : ''}`,
			value: ''
		});

		// User cancelled the input
		if (inputTitle === undefined) {
			return;
		}

		// Use default title if user pressed enter without typing
		const title = inputTitle.trim() || `Line ${lineNumber + 1}`;

		// Ask user for priority
		const selectedPriority = await vscode.window.showQuickPick(
			priorityOptions.map(option => ({
				label: option.label,
				value: option.value
			})),
			{
				placeHolder: 'Select priority level',
				canPickMany: false
			}
		);

		// User cancelled the priority selection
		if (!selectedPriority) {
			return;
		}

		// Check if tag already exists for this line
		const existingTagIndex = tags.findIndex(tag => 
			tag.filePath === filePath && tag.lineNumber === lineNumber
		);

		const newTag: Tag = {
			title,
			filePath,
			lineNumber,
			lineText,
			priority: (selectedPriority as any).value
		};

		if (existingTagIndex >= 0) {
			// Update existing tag
			tags[existingTagIndex] = newTag;
			vscode.window.showInformationMessage(`Tag updated: "${title}" (${(selectedPriority as any).value})`);
		} else {
			// Add new tag
			tags.push(newTag);
			vscode.window.showInformationMessage(`Tag created: "${title}" (${(selectedPriority as any).value})`);
		}

		// Save tags to global state
		await context.globalState.update('tags', tags);

		// Update decorations for current editor
		updateDecorations(editor);
	});

	// Command to show all tags and navigate to selected one
	const showTagsCommand = vscode.commands.registerCommand('tagger.showTags', async () => {
		if (tags.length === 0) {
			vscode.window.showInformationMessage('No tags found');
			return;
		}

		// Create quick pick items
		const quickPickItems: vscode.QuickPickItem[] = tags.map(tag => {
			const priorityOption = priorityOptions.find(p => p.value === tag.priority);
			return {
				label: `${priorityOption?.emoji || ''} ${tag.title}`,
				description: `Line ${tag.lineNumber + 1}`,
				detail: `${vscode.workspace.asRelativePath(tag.filePath)}: ${tag.lineText}`,
				tag: tag
			};
		});

		// Show quick pick
		const selectedItem = await vscode.window.showQuickPick(quickPickItems, {
			placeHolder: 'Select a tag to jump to',
			matchOnDescription: true,
			matchOnDetail: true
		});

		if (selectedItem) {
			const tag = (selectedItem as any).tag as Tag;
			
			// Open the file and navigate to the line
			try {
				const document = await vscode.workspace.openTextDocument(tag.filePath);
				const editor = await vscode.window.showTextDocument(document);
				
				// Move cursor to the tagged line
				const position = new vscode.Position(tag.lineNumber, 0);
				editor.selection = new vscode.Selection(position, position);
				editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
				
				// Update decorations for the opened editor
				updateDecorations(editor);
			} catch (error) {
				vscode.window.showErrorMessage(`Could not open file: ${tag.filePath}`);
				
				// Remove invalid tag
				const tagIndex = tags.findIndex(t => 
					t.filePath === tag.filePath && t.lineNumber === tag.lineNumber
				);
				if (tagIndex >= 0) {
					tags.splice(tagIndex, 1);
					await context.globalState.update('tags', tags);
				}
			}
		}
	});

	// Function to update decorations for an editor
	function updateDecorations(editor: vscode.TextEditor) {
		const filePath = editor.document.uri.fsPath;
		
		// Clear all decorations first
		decorationTypes.forEach(decorationType => {
			editor.setDecorations(decorationType, []);
		});

		// Group tags by priority for this file
		const tagsByPriority = new Map<string, vscode.Range[]>();
		
		tags.filter(tag => tag.filePath === filePath).forEach(tag => {
			if (!tagsByPriority.has(tag.priority)) {
				tagsByPriority.set(tag.priority, []);
			}
			const range = new vscode.Range(tag.lineNumber, 0, tag.lineNumber, editor.document.lineAt(tag.lineNumber).text.length);
			tagsByPriority.get(tag.priority)!.push(range);
		});

		// Apply decorations for each priority
		tagsByPriority.forEach((ranges, priority) => {
			const decorationType = decorationTypes.get(priority);
			if (decorationType) {
				editor.setDecorations(decorationType, ranges);
			}
		});
	}

	// Register commands
	context.subscriptions.push(setTagCommand);
	context.subscriptions.push(showTagsCommand);
}

// This method is called when your extension is deactivated
export function deactivate() {
	// Dispose all decoration types
	if (decorationTypes) {
		decorationTypes.forEach(decorationType => {
			decorationType.dispose();
		});
	}
}
