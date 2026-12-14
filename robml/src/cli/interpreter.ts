import { BinaryExpression, Block, BoolLiteral, Entrypoint, Expression, FunctionCall, FunctionCallStmt, FunctionDef, IfStmt, LoopStmt, MovementStmt, Not, NumberLiteral, Parameter, ReturnStmt, RoboMlVisitor, RoboProgram, RotationStmt, SetSpeedStmt, VariableAffStmt, VariableDeclStmt, VariableRef } from "../semantics/robo-ml-visitor.js";


export class RoboMLInterpreter implements RoboMlVisitor {
    visitBlock(node: Block) {
        throw new Error("Method not implemented.");
    }
    visitEntrypoint(node: Entrypoint) {
        throw new Error("Method not implemented.");
    }
    visitExpression(node: Expression) {
        throw new Error("Method not implemented.");
    }
    visitNot(node: Not) {
        throw new Error("Method not implemented.");
    }
    visitBoolLiteral(node: BoolLiteral) {
        throw new Error("Method not implemented.");
    }
    visitNumberLiteral(node: NumberLiteral) {
        throw new Error("Method not implemented.");
    }
    visitFunctionCall(node: FunctionCall) {
        throw new Error("Method not implemented.");
    }
    visitVariableRef(node: VariableRef) {
        throw new Error("Method not implemented.");
    }
    visitBinaryExpression(node: BinaryExpression) {
        throw new Error("Method not implemented.");
    }
    visitFunctionCallStmt(node: FunctionCallStmt) {
        throw new Error("Method not implemented.");
    }
    visitFunctionDef(node: FunctionDef) {
        throw new Error("Method not implemented.");
    }
    visitIfStmt(node: IfStmt) {
        throw new Error("Method not implemented.");
    }
    visitLoopStmt(node: LoopStmt) {
        throw new Error("Method not implemented.");
    }
    visitMovementStmt(node: MovementStmt) {
        throw new Error("Method not implemented.");
    }
    visitParameter(node: Parameter) {
        throw new Error("Method not implemented.");
    }
    visitReturnStmt(node: ReturnStmt) {
        throw new Error("Method not implemented.");
    }
    visitRoboProgram(node: RoboProgram) {
        throw new Error("Method not implemented.");
    }
    visitRotationStmt(node: RotationStmt) {
        throw new Error("Method not implemented.");
    }
    visitSetSpeedStmt(node: SetSpeedStmt) {
        throw new Error("Method not implemented.");
    }
    visitVariableAffStmt(node: VariableAffStmt) {
        throw new Error("Method not implemented.");
    }
    visitVariableDeclStmt(node: VariableDeclStmt) {
        throw new Error("Method not implemented.");
    }

}