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

type ValueNumber = number;
type ValueBool = boolean;
type SymbolTable = { parent: SymbolTable | undefined, symbols: { [key: string]: ValueNumber | ValueBool } };

export class RoboMlInterpreter implements RoboMlVisitor {

    public scene: Scene;
    private robot: Robot;
    private currentST: SymbolTable;

    private perFctST: { [key: string]: SymbolTable } = {};

    constructor() {
        this.scene = new BaseScene();
        this.robot = this.scene.robot;
        this.currentST = { parent: undefined, symbols: {} }
    }

    visitRoboProgram(node: RoboProgram) {
        node.entrypoint.accept(this);
        node.defs.forEach(d => d.accept(this));
    }

    visitEntrypoint(node: Entrypoint) {
        return `void entry() ${node.body.accept(this)}`;
    }

    visitBlock(node: Block) {

        // return `{\n${node.statements.map(s => this.indent(`${s.accept(this)}`)).join("\n")}\n}`;
    }

    visitBinaryExpression(node: BinaryExpression) {
        const left = node.left.accept(this);
        const right = node.right.accept(this);
        return `${left} ${node.operator} ${right}`;
    }

    visitBoolLiteral(node: BoolLiteral) {
        return node.value.toString();
    }

    visitCastExpression(node: CastExpression) {
        // default is mm
        const val = node.expr.accept(this);
        return `${val}${node.unit === 'cm' ? ' * 10' : ''}`;
    }

    visitFunctionCall(node: FunctionCall) {
        const exprs = node.parameters.map(p => p.accept(this));
        return `${node.ref.ref?.name}(${exprs.join(', ')});`
    }

    visitFunctionCallStmt(node: FunctionCallStmt) {
        const exprs = node.parameters.map(p => p.accept(this));
        return `${node.voidfct.ref?.name}(${exprs.join(', ')});`
    }

    visitFunctionDef(node: FunctionDef) {
        const params = node.parameters.map(p => p.accept(this));
        console.log(params)
        this.perFctST[node.name] = { parent: undefined, symbols: {} };
        this.currentST = this.perFctST[node.name];

        node.parameters.map(p => p.accept(this));
        // return `${this.typesTable[node.returnType]} ${node.name} (${}) ${node.body} `
    }

    visitIfStmt(node: IfStmt) {
        let ifstmt = `if(${node.condition.accept(this)}) ${node.thenBlock.accept(this)}`;
        if (node.elseBlock)
            ifstmt += `\nelse ${node.elseBlock.accept(this)}`;
        return ifstmt;
    }

    visitLoopStmt(node: LoopStmt) {
        return `while(${node.condition.accept(this)}) ${node.block.accept(this)}`;
    }

    visitMovementStmt(node: MovementStmt) {
        const valMM: string = node.expr.accept(this);
        return `move${node.direction}(${valMM}); `;

    }

    visitNumberLiteral(node: NumberLiteral) {
        return node.value;
    }

    visitParameter(node: Parameter) {
        switch (node.type) {
            case 'bool': return [node.name, false];
            case 'number': return [node.name, 0];
        }
    }

    visitReturnStmt(node: ReturnStmt) {
        return `return${node.expr ? ` ${node.expr.accept(this)}` : ''};`
    }

    visitRotationStmt(node: RotationStmt) {
        let deg = node.angle.accept(this);
        return `rotate(${deg}, ${node.rotation === 'Counterclock'});`;
    }

    visitSetSpeedStmt(node: SetSpeedStmt) {
        let mmPS = node.value.accept(this);
        return `speedMMPS = ${mmPS};`;
    }

    visitUnaryExpression(node: UnaryExpression) {
        let val = node.operand.accept(this);
        switch (node.operator) {
            case '-': return `-${val}`;
            case 'not': return `!${val}`;
            default: return val;
        }
    }

    visitVariableAffStmt(node: VariableAffStmt) {
        return `${node.ref.ref?.name} = ${node.expr.accept(this)};`;
    }

    visitVariableDeclStmt(node: VariableDeclStmt) {
        // return `${this.typesTable[node.type]} ${node.name} = ${node.value.accept(this)};`;
    }

    visitVariableRef(node: VariableRef) {
        return `${node.decl.ref?.name}`;
    }

    visitSensorCall(node: SensorCall) {
        console.log(node.sensor, `${node.sensor.toString()}()`)
        return `${node.sensor.toString()}()`
    }

}