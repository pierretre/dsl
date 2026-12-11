grammar RoboML

import 'Terminals'
import 'idm-types'
import 'XMLType-types'

entry RoboProgram returns RoboProgram:
    entrypoint=Entrypoint   defs+=FunctionDef*
;

Entrypoint returns Entrypoint:
    {Entrypoint} 'let' 'void' 'entry' '()' body=Block
;

FunctionDef returns FunctionDef:
    'let' returnType=FunctionType name=ID ( '(' (parameters+=Parameter("," parameters+=Parameter  )* )? ')' ) body=Block
;

Parameter returns VariableDeclStmt:
    type=VarType name=ID;

Block returns Block:
    '{' statements+=Statement* '}';

Statement returns Statement:
    (SetSpeedStmt | IfStmt | LoopStmt | VariableAffStmt | VariableDeclStmt | MovementStmt | RotationStmt | FunctionCallStmt | ReturnStmt)
;

ReturnStmt returns ReturnStmt:
    'return' (expr=Expression)?;

Expression returns Expression:
    NumeralExpression | BooleanExpression;

NumeralExpression returns ArithmeticOp:
    left=MultiplicativeExpression ({ArithmeticOp.left=current} operator=('+' | '-') right=MultiplicativeExpression)*;

MultiplicativeExpression returns ArithmeticOp:
    left=UnaryExpression ({ArithmeticOp.left=current} operator=('*' | '/') right=UnaryExpression)*;

UnaryExpression returns Expression:
    (Opposite | NumeralPrimaryExpression);

Opposite returns Opposite:
    '-' expr=NumeralPrimaryExpression;

NumeralPrimaryExpression returns Expression:
    NumeralConst | LiteralExpression;

NumeralConst returns NumeralConst:
    {NumeralConst} value=DOUBLE ('in' unit=Unit)?
;

SensorFunctionCall returns SensorFunctionCall:
    {SensorFunctionCall} ('getDistance()' | 'getTimestamp()') ('in' unit=Unit)?
;

BooleanExpression returns LogicOp:
    left=AndExpression ({LogicOp.left=current} operator='or' right=AndExpression)*
;

AndExpression returns LogicOp:
    left=ComparisonExpression ({LogicOp.left=current} operator='and' right=ComparisonExpression)*
;

ComparisonExpression returns ComparisonOp:
    (left=NumeralPrimaryExpression (operator=ComparisonOperator right=NumeralPrimaryExpression)?) | BooleanPrimaryExpression
;

BooleanPrimaryExpression returns Expression:
    BooleanConst | LiteralExpression
;

BooleanConst returns BooleanConst:
    {BooleanConst} value=BOOLEAN;

Not returns Not:
    'not' expr=BooleanPrimaryExpression;

LiteralExpression returns Expression:
    VariableRef | FunctionCall | Not | '(' Expression ')' | SensorFunctionCall
;

FunctionCall returns FunctionCall:
    ref=[FunctionDef:ID] ( '()' | '(' parameters+=Expression  ("," parameters+=Expression  )* ')')
;

VariableRef returns VariableRef:
    decl=[VariableDeclStmt:ID]
;

IfStmt returns IfStmt:
    'if' condition=BooleanExpression 'then' thenBlock=Block ( 'else' elseBlock=Block)?
;

LoopStmt returns LoopStmt:
    'loop' condition=BooleanExpression block=Block;

VariableDeclStmt returns VariableDeclStmt:
    'var' type=VarType name=ID '=' value=Expression;

VariableAffStmt returns VariableAffStmt:
    {VariableAffStmt} decl=[VariableDeclStmt:ID] '=' expr=Expression;

MovementStmt returns MovementStmt:
    direction=Direction expr=Expression;

RotationStmt returns RotationStmt:
    rotation=RotationDirection degrees=Expression;

SetSpeedStmt returns SetSpeedStmt:
    'setSpeed(' value=Expression ')';

FunctionCallStmt returns FunctionCallStmt:
    {FunctionCallStmt} voidfct=[FunctionDef:ID] ( '(' ( parameters+=Expression  ("," parameters+=Expression  )* ')')?);

Unit returns Unit:
    'mm' | 'cm';

ComparisonOperator returns ComparisonOperator:
    '<' | '<=' | '==' | '>=' | '>' | '!=';

VarType returns VarType:
    'number' | 'bool';

Direction returns Direction:
    'Forward' | 'Backward' | 'Left' | 'Right';

RotationDirection returns RotationDirection:
    'Clock' | 'CounterClock';

FunctionType returns FunctionType:
    VarType | 'void';