import { BinaryExpression, Block, BoolLiteral, CastExpression, Entrypoint, FunctionCall, FunctionCallStmt, FunctionDef, IfStmt, LoopStmt, MovementStmt, NumberLiteral, ReturnStmt, RoboMlVisitor, RoboProgram, RotationStmt, SensorCall, SetSpeedStmt, UnaryExpression, Parameter, VariableAffStmt, VariableDeclStmt, VariableRef } from "./robo-ml-visitor.js";

export class RoboMlCompiler implements RoboMlVisitor {

    private readonly typesTable: ({ [key: string]: string }) = { "number": "double", "boolean": "bool" };
    // private symbolTable: ({ [key: string]: string }) = { "_currentSpeed": "number" }

    private readonly HELPERS = {
        "moveForward": [
            'void moveForward(double mm) {',
            '\tunsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);',
            '\tOmni.setCarAdvance(speedMMPS);',
            '\tOmni.delayMS(ms);',
            '\tOmni.setCarStop(0);',
            '}'
        ],
        "moveBackward": [
            'void moveBackward(double mm) {',
            '\tunsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);',
            '\tOmni.setCarBackoff(speedMMPS);',
            '\tOmni.delayMS(ms);',
            '\tOmni.setCarStop(0);',
            '}'
        ],
        "moveLeft": [
            'void moveLeft(double mm) {',
            'unsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);',
            '\tOmni.setCarLeft(speedMMPS);',
            '\tOmni.delayMS(ms);',
            '\tOmni.setCarStop(0);',
            '}'
        ],
        "moveRight": [
            'void moveRight(double mm) {',
            'unsigned long ms = (unsigned long)(mm / speedMMPS * 1000.0);',
            '\tOmni.setCarRight(speedMMPS);',
            '\tOmni.delayMS(ms);',
            '\tOmni.setCarStop(0);',
            '}'
        ],
        "rotate": [
            'void rotate(double deg, bool left) {',
            '\tdouble r = sqrt(2.0) * Omni.getWheelspan() / 2.0;      // ≈ 212 mm',
            '\tunsigned long ms = (unsigned long)((deg * PI / 180.0) * r / speedMMPS * 1000.0);',
            '\tleft ? Omni.setCarRotateLeft(speedMMPS) : Omni.setCarRotateRight(speedMMPS);',
            '\tOmni.delayMS(ms);',
            '\tOmni.setCarStop(0);',
            '}'
        ],
        "getTimestamp": [
            'int getTimestamp() {',
            '\t//TODO implement this...',
            '}'
        ],
        "getDistance": [
            'void getDistance() {',
            '\t//TODO implement this...',
            '}'
        ],
    }

    private readonly setup = `
irqISR(irq1, isr1);
MotorWheel wheel1(3, 2, 4, 5, & irq1);

irqISR(irq2, isr2);
MotorWheel wheel2(11, 12, 14, 15, & irq2);

irqISR(irq3, isr3);
MotorWheel wheel3(9, 8, 16, 17, & irq3);

irqISR(irq4, isr4);
MotorWheel wheel4(10, 7, 18, 19, & irq4);

Omni4WD Omni(& wheel1, & wheel2, & wheel3, & wheel4);

void setup() {
    //TCCR0B=TCCR0B&0xf8|0x01;    // warning!! it will change millis()
    TCCR1B = TCCR1B & 0xf8 | 0x01; // Pin9,Pin10 PWM 31250Hz
    TCCR2B = TCCR2B & 0xf8 | 0x01; // Pin3,Pin11 PWM 31250Hz

    Omni.PIDEnable(0.31, 0.01, 0, 10);

    entry(); // Added to run the default main func.
} `;

    private readonly headers = `#include <PinChangeInt.h>
#include <PinChangeIntConfig.h>
#include <EEPROM.h>
#define _NAMIKI_MOTOR	 //for Namiki 22CL-103501PG80:1
#include <fuzzy_table.h>
#include <PID_Beta6.h>
#include <MotorWheel.h>
#include <Omni4WD.h>`;

    private indent(text: string): string {
        return text.split('\n').map(l => '\t' + l).join('\n');
    }

    compile(model: RoboProgram): string {
        return this.visitRoboProgram(model);
    }

    visitRoboProgram(node: RoboProgram) {
        return [
            this.headers,
            Object.values(this.HELPERS).flat().join('\n'),
            this.setup,
            node.entrypoint.accept(this),
            ...node.defs.map(d => d.accept(this))
        ].join("\n\n");
    }

    visitEntrypoint(node: Entrypoint) {
        return `void entry() ${node.body.accept(this)}`;
    }

    visitBlock(node: Block) {
        return `{\n${node.statements.map(s => this.indent(`${s.accept(this)}`)).join("\n")}\n}`;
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
        return node.unit === 'cm' ? `(${val} * 10)` : val;
    }

    visitFunctionCall(node: FunctionCall) {
        const exprs = node.parameters.map(p => p.accept(this));
        return `${node.ref.ref?.name}(${exprs.join(', ')})`
    }

    visitFunctionCallStmt(node: FunctionCallStmt) {
        const exprs = node.parameters.map(p => p.accept(this));
        return `${node.ref.ref?.name}(${exprs.join(', ')});`
    }

    visitFunctionDef(node: FunctionDef) {
        return `${this.typesTable[node.returnType]} ${node.name} (${node.parameters.map(p => p.accept(this)).join(', ')}) ${node.body.accept(this)}`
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
        return `${node.value}`;
    }

    visitParameter(node: Parameter) {
        return `${this.typesTable[node.type]} ${node.name}`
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
        return `${this.typesTable[node.type]} ${node.name} = ${node.value.accept(this)};`;
    }

    visitVariableRef(node: VariableRef) {
        return `${node.decl.ref?.name}`;
    }

    visitSensorCall(node: SensorCall) {
        console.log(node.sensor, `${node.sensor.toString()}()`)
        return `${node.sensor.toString()}()`
    }
}