import { EmptyFileSystem, URI } from 'langium';
import { startLanguageServer } from 'langium/lsp';
import { BrowserMessageReader, BrowserMessageWriter, createConnection } from 'vscode-languageserver/browser.js';
import { createRoboMlServices } from './robo-ml-module.js';
import { RoboProgram } from './generated/ast.js';

declare const self: DedicatedWorkerGlobalScope;

const messageReader = new BrowserMessageReader(self);
const messageWriter = new BrowserMessageWriter(self);

const connection = createConnection(messageReader, messageWriter);

const { shared } = createRoboMlServices({ connection, ...EmptyFileSystem });


function getModelFromUri(uri: string): RoboProgram | undefined {
    const document = shared.workspace.LangiumDocuments.getDocument(URI.parse(uri));
    if (document && document.diagnostics === undefined || document?.diagnostics?.filter((i) => i.severity === 1).length === 0) {
        return document.parseResult.value as RoboProgram;
    }
    return undefined;
}

// On notif received on 'custom/parseAndValidate' send notif back to 'custom/parseAndValidate' on the server
connection.onNotification("custom/parseAndValidate", (uri: string) => connection.sendNotification("custom/parseAndValidate", "Hi mom"));
startLanguageServer(shared);