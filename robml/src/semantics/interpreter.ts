import { time } from "console";
import { Robot, Timestamp } from "../web/simulator/entities.js";
import { BaseScene, Scene } from "../web/simulator/scene.js";
import {
    BinaryExpression,
    Block,
    BoolLiteral,
    CastExpression,
    Entrypoint,
    FunctionCall,
    FunctionCallStmt,
    FunctionDef,
    IfStmt,
    LoopStmt,
    MovementStmt,
    NumberLiteral,
    Parameter,
    ReturnStmt,
    RoboMlVisitor,
    RoboProgram,
    RotationStmt,
    SensorCall,
    SetSpeedStmt,
    UnaryExpression,
    VariableAffStmt,
    VariableDeclStmt,
    VariableRef,
} from "./robo-ml-visitor.js";

type SymbolTable = Map<string, number | boolean>;
type FuncSignature = { params: Variable[], body: Block };
type Variable = { name: string, value: number | boolean };

export class RoboMlInterpreter implements RoboMlVisitor {

    private scene: Scene;
    private robot: Robot;
    private currentST: SymbolTable;
    private stackST: SymbolTable[];
    private buf = null;
    private funcTable: Map<string, FuncSignature>;
    private sceneCallback: ((scene: Scene) => void) | undefined = undefined;

    constructor() {
        this.scene = new BaseScene();
        this.robot = this.scene.robot;
        this.currentST = new Map();
        this.stackST = [];
        this.funcTable = new Map();
    }

    interprete(model: RoboProgram, sceneCallback: (scene: Scene) => void) {

        this.sceneCallback = sceneCallback;
        model.accept(this);
        return this.scene;
    }

    private registerScene(offset: number) {
        this.scene.timestamps.push(new Timestamp(this.lastTM + offset, this.robot));
        if (this.scene.timestamps.length > 10 && this.sceneCallback !== undefined) {
            console.log("flushing")
            this.sceneCallback(this.scene)
            this.scene.timestamps = this.scene.timestamps.slice(-1);
        }
    }

    private get lastTM(): number {
        return this.scene.timestamps[this.scene.timestamps.length - 1].time;
    }

    visitRoboProgram(node: RoboProgram) {
        node.entrypoint.accept(this);
        node.defs.forEach(d => d.accept(this));
    }

    visitEntrypoint(node: Entrypoint) {
        node.body.accept(this);
    }

    visitFunctionDef(node: FunctionDef) {
        const params = node.parameters.map(p => p.accept(this));
        console.log("params for funcdef", node.name, params)
        this.funcTable.set(node.name, { params: params, body: node.body });
    }

    visitParameter(node: Parameter) {
        switch (node.type) {
            case 'bool': return { name: node.name, value: false };
            case 'number': return { name: node.name, value: 0 };
        }
    }

    visitBlock(node: Block) {
        node.statements.forEach(s => s.accept(this));
    }

    visitBinaryExpression(node: BinaryExpression) {
        const left = node.left.accept(this);
        const right = node.right.accept(this);
        switch (node.operator) {
            case '*': return left * right;
            case '/': return left / right;
            case '+': return left + right;
            case '-': return left - right;
            case '%': return left % right;
            case '<': return left < right;
            case '<=': return left <= right;
            case '>': return left > right;
            case '>=': return left >= right;
            case '==': return left == right;
            case '!=': return left != right;
        }
    }

    visitBoolLiteral(node: BoolLiteral) {
        return node.value === 'true';
    }

    visitCastExpression(node: CastExpression) {
        // default is mm
        return node.expr.accept(this) * (node.unit === 'cm' ? 10 : 1);
    }

    visitFunctionCall(node: FunctionCall) {
        const exprs = node.parameters.map(p => p.accept(this));
        const funcName = node.ref.ref?.name;
        if (funcName && this.funcTable.has(funcName)) {
            this.stackST.push(this.currentST);
            this.currentST = new Map();

            const func = this.funcTable.get(funcName);
            if (!func) {
                throw new Error(`function ${funcName} could not be retrieved from func table!`);
            }

            if (exprs.length !== func.params.length) {
                throw new Error(`call to function ${funcName} does not match arguments: expected ${func.params.length}, received ${exprs.length}`);
            }

            for (let i = 0; i < func.params.length; i++) {
                const fp: Variable = func.params[i];
                this.currentST.set(fp.name, exprs[i]);
            }
            func.body.accept(this);
            this.currentST = this.stackST.pop() ?? new Map() // -> removes last function scope (symbol table)
        }

        if (this.buf !== null) {
            const tmp = this.buf;
            this.buf = null;
            return tmp;
        }
    }

    visitFunctionCallStmt(node: FunctionCallStmt) {
        const exprs = node.parameters.map(p => p.accept(this));
        const funcName = node.ref.ref?.name;
        if (funcName && this.funcTable.has(funcName)) {
            this.stackST.push(this.currentST);
            this.currentST = new Map();

            const func = this.funcTable.get(funcName);
            if (!func) {
                throw new Error(`function ${funcName} could not be retrieved from func table!`);
            }

            if (exprs.length !== func.params.length) {
                throw new Error(`call to function ${funcName} does not match arguments: expected ${func.params.length}, received ${exprs.length}`);
            }

            for (let i = 0; i < func.params.length; i++) {
                const fp: Variable = func.params[i];
                this.currentST.set(fp.name, exprs[i]);
            }

            func.body.accept(this);
            this.currentST = this.stackST.pop() ?? new Map() // -> removes last function scope (symbol table)
        }
    }

    visitIfStmt(node: IfStmt) {
        const cond = node.condition.accept(this);
        if (cond === true) {
            node.thenBlock.accept(this)
        }
        if (node.elseBlock) {
            node.elseBlock.accept(this);
        }
    }

    visitLoopStmt(node: LoopStmt) {
        let cond = node.condition.accept(this);
        while (cond === true) {
            node.block.accept(this);
            cond = node.condition.accept(this)
        }
    }

    visitMovementStmt(node: MovementStmt) {
        const dist: number = node.expr.accept(this) as number;
        switch (node.direction) {
            case 'Forward': this.robot.move(dist); break;
            case 'Backward': this.robot.move(-dist); break;
            case 'Left': this.robot.side(-dist); break;
            case 'Right': this.robot.side(dist); break;
        }
        this.registerScene(dist * 1000 / this.robot.speed);
    }

    visitNumberLiteral(node: NumberLiteral) {
        return node.value;
    }

    visitReturnStmt(node: ReturnStmt) {
        if (node.expr) {
            this.buf = node.expr.accept(this);
        }
    }

    visitRotationStmt(node: RotationStmt) {
        const angle = node.angle.accept(this);
        switch (node.rotation) {
            case 'Clock': this.robot.turn(angle); break;
            case 'Counterclock': this.robot.turn(-angle); break;
        }
        this.registerScene(angle * 1000 / this.robot.speed);
    }

    visitSetSpeedStmt(node: SetSpeedStmt) {
        let mmPS = node.value.accept(this);
        this.robot.speed = mmPS;
    }

    visitUnaryExpression(node: UnaryExpression) {
        let val = node.operand.accept(this);
        switch (node.operator) {
            case 'not': return !val;
            case '-': return -val;
            default: return val;
        }
    }

    visitVariableAffStmt(node: VariableAffStmt) {
        const varName = node.ref.ref?.name ?? "undefined";
        if (!this.currentST.has(varName)) {
            throw new Error(`var ${node.ref.ref?.name} not found in ST`)
        }
        this.currentST.set(varName, node.expr.accept(this));
    }

    visitVariableDeclStmt(node: VariableDeclStmt) {
        this.currentST.set(node.name, node.value.accept(this));
    }

    visitVariableRef(node: VariableRef) {
        const varName = node.decl.ref?.name ?? "undefined";
        if (!this.currentST.has(varName)) {
            throw new Error(`var ${varName} not found in ST`)
        }
        return this.currentST.get(varName)
    }

    visitSensorCall(node: SensorCall) {
        // TODO
    }

}