grammar RoboML

terminal ID returns string:'^'? ('a' ..'z' | 'A' ..'Z' | '_' )('a' ..'z' | 'A' ..'Z' | '_' | '0' ..'9' )*;
terminal NUMBER returns number: /[0-9]+(\.[0-9]+)?/;
hidden terminal ML_COMMENT returns string: '//' !('\n' | '\r')*;
hidden terminal SL_COMMENT returns string:'//'  !('\n' | '\r' )('\r'? '\n' )?;
hidden terminal WS returns string:(' ' | '\t' | '\r' | '\n' )+;

VarType returns string:
    'number' | 'bool';

FunctionType returns string:
    VarType | 'void';

Unit returns string:
    'mm' | 'cm';

entry RoboProgram:
    entrypoint=Entrypoint   defs+=FunctionDef*
;

Entrypoint:
    'let' 'void' 'entry' '(' ')' body=Block
;

FunctionDef:
    'let' returnType=FunctionType name=ID ( '(' (parameters+=Parameter("," parameters+=Parameter  )* )? ')' ) body=Block
;

Parameter:
    type=VarType name=ID;

Block:
    '{' statements+=Statement* '}';

Statement:
    (SetSpeedStmt | IfStmt | LoopStmt | VariableAffStmt | VariableDeclStmt | MovementStmt | RotationStmt | FunctionCallStmt | ReturnStmt)
;

ReturnStmt:
    'return' (expr=Expression)?;

Expression:
    OrExpression;

OrExpression infers Expression:
    AndExpression ({infer BinaryExpression.left=current} operator='or' right=AndExpression)*;

AndExpression infers Expression:
    EqualityExpression ({infer BinaryExpression.left=current} operator='and' right=EqualityExpression)*;

EqualityExpression infers Expression:
    ComparisonExpression ({infer BinaryExpression.left=current} operator=('==' | '!=') right=ComparisonExpression)*;

ComparisonExpression infers Expression:
    AdditiveExpression ({infer BinaryExpression.left=current} operator=('<' | '<=' | '>' | '>=') right=AdditiveExpression)*;

AdditiveExpression infers Expression:
    MultiplicativeExpression ({infer BinaryExpression.left=current} operator=('+' | '-') right=MultiplicativeExpression)*;

MultiplicativeExpression infers Expression:
    UnaryExpression ({infer BinaryExpression.left=current} operator=('*' | '/' | '%') right=UnaryExpression)*;

UnaryExpression infers Expression:
    {infer UnaryExpression} operator=('not' | '-') operand=UnaryExpression
    | PrimaryExpression
    | CastExpression;

PrimaryExpression infers Expression:
    '(' Expression ')'
    | Literal
    | VariableRef
    | FunctionCall
    | SensorCall;

Literal infers Expression:
    NumberLiteral|BoolLiteral;

NumberLiteral:
    value=NUMBER;

BoolLiteral:
    value=('true'|'false');

CastExpression infers Expression:
    PrimaryExpression ({infer CastExpression.expr=current} 'in' unit=Unit)*;

FunctionCall:
    ref=[FunctionDef:ID] '(' (parameters+=Expression  ("," parameters+=Expression)*)? ')'
;

SensorCall:
    sensor=('getDistance' | 'getTimestamp') '(' ')';

VariableRef:
    decl=[Variable:ID]
;

IfStmt:
    'if' condition=Expression 'then' thenBlock=Block ( 'else' elseBlock=Block)?
;

LoopStmt:
    'loop' condition=Expression block=Block;

VariableDeclStmt:
    'var' type=VarType name=ID '=' value=Expression;

type Variable = VariableDeclStmt | Parameter;

VariableAffStmt:
    ref=[Variable:ID] '=' expr=Expression;

MovementStmt:
    direction=('Forward' | 'Backward' | 'Left' | 'Right') expr=Expression;

RotationStmt:
    rotation=('Clock'|'Counterclock') angle=Expression;

SetSpeedStmt:
    'setSpeed' '(' value=Expression ')';

FunctionCallStmt:
    ref=[FunctionDef:ID]  '(' ( parameters+=Expression  ("," parameters+=Expression  )*)? ')';
