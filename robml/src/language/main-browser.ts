import { EmptyFileSystem, URI } from 'langium';
import { startLanguageServer } from 'langium/lsp';
import { BrowserMessageReader, BrowserMessageWriter, createConnection } from 'vscode-languageserver/browser.js';
import { createRoboMlServices } from './robo-ml-module.js';
import { RoboProgram } from '../semantics/robo-ml-visitor.js';
import { Scene } from '../web/simulator/scene.js';

declare const self: DedicatedWorkerGlobalScope;

const messageReader = new BrowserMessageReader(self);
const messageWriter = new BrowserMessageWriter(self);

const connection = createConnection(messageReader, messageWriter);

const { shared, RoboMl } = createRoboMlServices({ connection, ...EmptyFileSystem });


startLanguageServer(shared);

function getModelFromUri(uri: string): RoboProgram | undefined {
    const document = shared.workspace.LangiumDocuments.getDocument(URI.parse(uri));
    if (document && document.diagnostics === undefined || document?.diagnostics?.filter((i) => i.severity === 1).length === 0) {
        return document.parseResult.value as RoboProgram;
    }
    return undefined;
}


function execute({ uri }: { uri: string }) {
    console.log("Execute...", uri)
    const model = getModelFromUri(uri) as RoboProgram;
    if (!model) { console.error('No valid model for', uri); return; }
    const scene = RoboMl.visitors.RoboMlInterpreter.interprete(model, sceneCallback);
    connection.sendNotification("custom/execute", scene);
}

const sceneCallback = (scene: Scene) => {
    connection.sendNotification("custom/execute", scene);
}

connection.onNotification("custom/parseAndValidate", ({ uri }: { uri: string }) => {
    console.log("main-browser receiveed 'custom/parseAndValidate' with uri=" + uri)
    connection.sendNotification("custom/parseAndValidate", getModelFromUri(uri))
});
connection.onNotification("custom/execute", execute);


